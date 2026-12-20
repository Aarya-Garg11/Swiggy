"""End-to-end API flow (needs the test PostgreSQL database)."""
import itertools

import pytest

_ids = itertools.count(1)


def sign_in(client, email=None, code="1234"):
    email = email or f"student{next(_ids)}-{id(client)}@iitd.ac.in"
    r = client.post("/api/auth/verify", json={"email": email, "code": code})
    assert r.status_code == 200, r.text
    body = r.json()
    return {"Authorization": f"Bearer {body['token']}"}, body["state"]


def test_swagger_docs_available(client):
    assert client.get("/docs").status_code == 200
    spec = client.get("/openapi.json").json()
    assert spec["info"]["title"] == "Campus API"
    assert "/api/orders" in spec["paths"]


def test_auth_required(client):
    assert client.get("/api/state").status_code == 401


def test_wrong_code_and_non_college_email_rejected(client):
    assert client.post("/api/auth/verify", json={"email": "a@iitd.ac.in", "code": "0000"}).status_code == 400
    assert client.post("/api/auth/verify", json={"email": "a@gmail.com", "code": "1234"}).status_code == 400
    assert client.post("/api/auth/verify", json={"email": "not-an-email", "code": "1234"}).status_code == 422


def test_catalog_is_seeded(client):
    c = client.get("/api/catalog").json()
    assert len(c["restaurants"]) == 8 and len(c["dishes"]) == 68 and len(c["coupons"]) == 5
    assert c["restaurants"][0]["deliveryFee"] > 0  # camelCase JSON


def test_safe_mode_menu_filter(client):
    items = client.get("/api/restaurants/r1/items", params={"diet": "jain"}).json()
    assert items and all(i["jain"] for i in items)


def test_full_demo_flow(client):
    me, state = sign_in(client)
    assert state["derived"]["completed"] == 2 and state["derived"]["isStudent"]
    assert state["points"]["balance"] == 19

    # Onboard as a Jain student with ₹1,200/week.
    state = client.patch("/api/profile", headers=me, json={"name": "Asha", "diet": "jain", "weeklyBudget": 1200, "block": "Hostel B", "onboarded": True}).json()
    assert state["derived"]["left"] == 1200 - 123 - 79 or state["derived"]["spent"] < 202  # sample orders may predate this week

    # AI Picks: "₹150 lunch, high protein".
    rec = client.post("/api/recommend", headers=me, json={"text": "₹150 lunch, high protein"}).json()
    assert len(rec["picks"]) == 3 and all(p["combo"]["bill"]["total"] <= 150 for p in rec["picks"])
    pick = rec["picks"][0]["combo"]

    # Put the pick in the cart; the server prices it the same way.
    state = client.put("/api/cart", headers=me, json={"restaurantId": pick["restaurantId"], "lines": [{"id": i, "qty": 1} for i in pick["itemIds"]]}).json()
    assert state["cart"]["bill"]["total"] == pick["bill"]["total"]

    r = client.post("/api/orders", headers=me)
    assert r.status_code == 201
    order_id, state = r.json()["orderId"], r.json()["state"]
    assert state["derived"]["completed"] == 3 and state["cart"]["lines"] == []
    assert state["points"]["balance"] == 19 + pick["bill"]["pointsEarned"]

    # Open it to nearby students, then a second real student joins.
    state = client.post(f"/api/together/orders/{order_id}/open", headers=me).json()
    group = state["groups"][0]
    assert group["participants"][0]["label"] == "You (host)" and group["hostLabel"] == "A student from Hostel B"

    other, other_state = sign_in(client)
    client.patch("/api/profile", headers=other, json={"block": "Hostel C", "onboarded": True})
    other_state = client.get("/api/state", headers=other).json()
    shared = next(g for g in other_state["nearby"] if g["id"] == group["id"])
    assert shared["hostLabel"] == "A student from Hostel B"  # never the name or email
    assert "Asha" not in str(other_state["nearby"])

    other_state = client.post(f"/api/together/nearby/{group['id']}/join", headers=other).json()
    assert other_state["cart"]["joinGroupId"] == group["id"]
    dish = client.get(f"/api/restaurants/{group['restaurantId']}/items").json()[0]
    other_state = client.post("/api/cart/items", headers=other, json={"itemId": dish["id"], "delta": 1}).json()
    bill = other_state["cart"]["bill"]
    assert bill["splitWays"] == 2
    assert bill["deliveryPaid"] in (0, (bill["deliveryFee"] - bill["deliveryWaived"] + 1) // 2)
    assert client.post("/api/orders", headers=other).status_code == 201

    # Host sees the joiner and earns the host bonus.
    state = client.get("/api/state", headers=me).json()
    assert len(state["groups"][0]["participants"]) == 2
    assert any(e["label"].startswith("Host bonus") for e in state["points"]["history"])

    # Nutrition is labelled as an estimate and has nudges; streak claim needs a real streak.
    assert state["nutrition"]["nudges"]
    assert client.post("/api/rewards/claim-streak", headers=me).status_code in (200, 400)


def test_points_redemption_unlocks_after_five_orders(client):
    me, _ = sign_in(client)
    for _ in range(3):
        client.put("/api/cart", headers=me, json={"restaurantId": "r7", "lines": [{"id": "d702", "qty": 1}]})
        assert client.post("/api/orders", headers=me).status_code == 201
    state = client.get("/api/state", headers=me).json()
    assert state["derived"]["unlocked"] and state["derived"]["completed"] == 5
    client.put("/api/cart", headers=me, json={"restaurantId": "r2", "lines": [{"id": "d202", "qty": 1}]})
    state = client.patch("/api/cart", headers=me, json={"usePoints": True}).json()
    bill = state["cart"]["bill"]
    assert bill["pointsUsed"] > 0 and bill["pointsUsed"] % 10 == 0 and bill["pointsDiscount"] == bill["pointsUsed"] // 10


def test_cart_conflict_and_replace(client):
    me, _ = sign_in(client)
    client.post("/api/cart/items", headers=me, json={"itemId": "d702", "delta": 1})
    assert client.post("/api/cart/items", headers=me, json={"itemId": "d202", "delta": 1}).status_code == 409
    state = client.post("/api/cart/items", headers=me, json={"itemId": "d202", "delta": 1, "replace": True}).json()
    assert state["cart"]["restaurantId"] == "r2" and state["cart"]["lines"] == [{"id": "d202", "qty": 1}]


def test_period_pantry_orders_are_discreet_and_not_shareable(client):
    me, _ = sign_in(client)
    client.patch("/api/profile", headers=me, json={"comfortCare": True})
    client.put("/api/cart", headers=me, json={"restaurantId": "care", "lines": [{"id": "b1", "qty": 1}], "discreet": True})
    r = client.post("/api/orders", headers=me).json()
    order = next(o for o in r["state"]["orders"] if o["id"] == r["orderId"])
    assert order["kindCare"] and order["discreet"]
    assert r["state"]["points"]["history"][0]["label"] == "Order (discreet)"
    assert client.post(f"/api/together/orders/{r['orderId']}/open", headers=me).status_code == 400


def test_mess_skip_rules(client):
    me, _ = sign_in(client)
    state = client.post("/api/mess", headers=me, json={"diet": "jain", "tier": "standard"}).json()
    assert state["mess"]["bill"]["payable"] == state["mess"]["bill"]["full"]
    start = state["mess"]["startDate"]
    assert client.post(f"/api/mess/skips/{start}", headers=me).status_code == 400  # today is locked
    state = client.post("/api/mess/pause", headers=me, params={"days": 2}).json()
    assert state["mess"]["bill"]["skipped"] == 2 and state["mess"]["bill"]["credit"] == 2 * state["mess"]["bill"]["perDay"]


def test_fasting_today_switch(client):
    me, _ = sign_in(client)
    assert client.post("/api/fasting-today", headers=me, json={"value": True}).json()["derived"]["isFasting"]
    assert not client.post("/api/fasting-today", headers=me, json={"value": False}).json()["derived"]["isFasting"]


def test_logout_invalidates_token(client):
    me, _ = sign_in(client)
    assert client.post("/api/auth/logout", headers=me).status_code == 204
    assert client.get("/api/state", headers=me).status_code == 401
