import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db
from ..deps import current_student
from ..seed import now_utc
from ..services.catalog import get_catalog
from ..services.state import build_state, cart_bill, get_cart, live_group, rewards_config, sourced_label

router = APIRouter(tags=["Cart & orders"])


@router.put("/cart", response_model=schemas.AppState, summary="Replace the cart")
def set_cart(body: schemas.CartSet, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    catalog = get_catalog(db)
    if catalog.restaurant(body.restaurant_id) is None:
        raise HTTPException(404, "Restaurant not found")
    for line in body.lines:
        item = catalog.item(line.id)
        if item is None or item["restaurant_id"] != body.restaurant_id:
            raise HTTPException(400, f"Item {line.id} isn't sold by this restaurant")
    cart = get_cart(db, me)
    cart.restaurant_id = body.restaurant_id
    cart.lines = [l.model_dump() for l in body.lines]
    cart.coupon_code = body.coupon_code
    cart.join_group_id = body.join_group_id
    cart.use_points = False
    if body.discreet is not None:
        cart.discreet = body.discreet
    db.commit()
    return build_state(db, me)


@router.post("/cart/items", response_model=schemas.AppState, summary="Add or remove one item")
def change_item(body: schemas.CartItemChange, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    item = get_catalog(db).item(body.item_id)
    if item is None:
        raise HTTPException(404, "Item not found")
    cart = get_cart(db, me)
    lines = [dict(l) for l in (cart.lines or [])]
    if lines and cart.restaurant_id != item["restaurant_id"]:
        if body.delta > 0 and not body.replace:
            raise HTTPException(status.HTTP_409_CONFLICT, "Your cart has items from another restaurant. Send replace=true to start a new cart")
        if body.delta > 0:
            lines, cart.join_group_id, cart.coupon_code = [], None, "auto"
    line = next((l for l in lines if l["id"] == item["id"]), None)
    if line:
        line["qty"] = max(0, min(50, line["qty"] + body.delta))
    elif body.delta > 0:
        lines.append({"id": item["id"], "qty": min(50, body.delta)})
    lines = [l for l in lines if l["qty"] > 0]
    cart.lines = lines
    cart.restaurant_id = item["restaurant_id"] if lines or cart.join_group_id else None
    if not lines and not cart.join_group_id:
        cart.coupon_code, cart.use_points = "auto", False
    db.commit()
    return build_state(db, me)


@router.patch("/cart", response_model=schemas.AppState, summary="Choose coupon, points and discreet delivery")
def patch_cart(body: schemas.CartPatch, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    cart = get_cart(db, me)
    data = body.model_dump(exclude_unset=True)
    if "coupon_code" in data and data["coupon_code"] != "unchanged":
        code = data["coupon_code"]
        if code not in (None, "auto") and code not in {c["code"] for c in get_catalog(db).coupons}:
            raise HTTPException(404, "Unknown coupon")
        cart.coupon_code = code
    if data.get("use_points") is not None:
        cart.use_points = data["use_points"]
    if data.get("discreet") is not None:
        cart.discreet = data["discreet"]
    db.commit()
    return build_state(db, me)


@router.delete("/cart", response_model=schemas.AppState, summary="Empty the cart")
def clear_cart(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    cart = get_cart(db, me)
    cart.restaurant_id, cart.lines, cart.coupon_code, cart.use_points, cart.join_group_id = None, [], "auto", False, None
    db.commit()
    return build_state(db, me)


@router.post("/orders", response_model=schemas.OrderPlacedOut, status_code=201, summary="Place the cart as an order (payment simulated)")
def place_order(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    """Re-prices the cart on the server, records the order, updates points, and joins
    the shared delivery if its window is still open."""
    catalog = get_catalog(db)
    cfg = rewards_config(db)
    cart = get_cart(db, me)
    bill, _ = cart_bill(db, catalog, me, cart, cfg)
    if bill is None or not bill.rows:
        raise HTTPException(400, "Your cart is empty")
    restaurant = catalog.restaurant(cart.restaurant_id)
    group = live_group(db, cart.join_group_id)
    is_care = restaurant["is_store"]
    now = now_utc()
    order = models.Order(
        id="o" + secrets.token_hex(4), student_id=me.id, restaurant_id=cart.restaurant_id, lines=list(cart.lines),
        original_total=bill.original_total, item_total=bill.item_total, coupon_code=bill.coupon_code, coupon_discount=bill.coupon_discount,
        delivery_fee=bill.delivery_fee - bill.delivery_waived, delivery_paid=bill.delivery_paid, points_used=bill.points_used,
        points_discount=bill.points_discount, total=bill.total, points_earned=bill.points_earned, kind_care=is_care,
        discreet=is_care and cart.discreet, joined_group_id=group.id if group else None, placed_at=now,
    )
    db.add(order)
    if bill.points_used:
        db.add(models.PointsEntry(student_id=me.id, label=f"Redeemed on order (₹{bill.points_discount} off)", delta=-bill.points_used, at=now))
    db.add(models.PointsEntry(student_id=me.id, label=sourced_label(order, restaurant), delta=bill.points_earned, at=now))
    if group:
        group.participants.append(models.Participant(student_id=me.id, label=f"A student from {me.block}", amount=bill.total,
                                                     items_count=sum(l["qty"] for l in cart.lines)))
        if group.host_student_id:  # a real student is hosting: they earn the host bonus
            db.add(models.PointsEntry(student_id=group.host_student_id, label=f"Host bonus · a student joined your {restaurant['name']} order",
                                      delta=cfg["orderTogetherHostBonus"], at=now))
    cart.restaurant_id, cart.lines, cart.coupon_code, cart.use_points, cart.join_group_id = None, [], "auto", False, None
    db.commit()
    return {"order_id": order.id, "state": build_state(db, me)}
