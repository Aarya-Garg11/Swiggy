"""Safe Mode, fasting and AI Picks (no database needed)."""
from datetime import date

from app.services.catalog import catalog_from_seed
from app.services.recommender import parse_query, recommend
from app.services.safety import check_item, is_fasting_today, is_safe

CAT = catalog_from_seed()
THURSDAY = date(2026, 12, 17)
FRIDAY = date(2026, 12, 18)


def test_jain_hides_onion_garlic_and_meat():
    jain_ok = [d for d in CAT.dishes() if is_safe(d, "jain", [])]
    assert jain_ok and all(d["diet"] == "veg" and d["jain"] for d in jain_ok)
    biryani = next(d for d in CAT.dishes() if d["diet"] == "nonveg")
    assert "Non-veg" in check_item(biryani, "jain", [])


def test_allergy_reason_names_the_allergen():
    with_peanut = next(d for d in CAT.dishes() if "peanut" in d["allergens"])
    assert "Contains peanut" in check_item(with_peanut, "nonveg", ["peanut"])


def test_care_products_are_never_hidden():
    care = next(i for i in CAT.items.values() if i["kind"] == "care")
    assert check_item(care, "jain", ["dairy"], True) == []


def test_fasting_schedule_and_today_only_override():
    assert is_fasting_today(["thu"], None, None, THURSDAY)
    assert not is_fasting_today(["thu"], None, None, FRIDAY)
    assert not is_fasting_today(["thu"], THURSDAY, False, THURSDAY)  # turned off just for today
    assert is_fasting_today([], THURSDAY, True, THURSDAY)
    assert not is_fasting_today([], THURSDAY, True, FRIDAY)  # yesterday's switch no longer counts


def test_fasting_shows_only_vrat_dishes():
    allowed = [d for d in CAT.dishes() if is_safe(d, "veg", [], True)]
    assert len(allowed) >= 5 and all(d["fasting"] for d in allowed)


def test_parse_query_demo_request():
    assert parse_query("₹150 lunch, high protein") == {"budget": 150, "highProtein": True, "meal": "lunch"}


def test_parse_query_vrat_is_not_quick_and_not_north_indian():
    q = parse_query("vrat thali under 200, I'm fasting")
    assert q["fasting"] and q["budget"] == 200 and "quick" not in q and "cuisine" not in q
    assert parse_query("something fast")["quick"]


def rec(**kw):
    base = dict(diet="jain", allergies=[], is_fasting=False, show_all=False, is_student=True, weekly_left=998)
    return recommend(CAT, {"budget": 150, "highProtein": True, "meal": "lunch", **kw.pop("filters", {})}, **{**base, **kw})


def test_recommendations_are_safe_within_budget_and_varied():
    r = rec()
    assert [k for k, _ in r.picks] == ["value", "healthy", "filling"]
    for _, c in r.picks:
        assert c.bill.total <= 150 and not c.unsafe
        assert all(is_safe(d, "jain", []) for d in c.items)
    assert len({c.restaurant["id"] for _, c in r.picks}) >= 2


def test_recommendation_capped_by_weekly_budget_left():
    r = rec(weekly_left=90)
    assert r.cap == 90 and any("weekly budget" in n for n in r.notes)
    assert all(c.bill.total <= 90 for _, c in r.picks)


def test_recommendation_is_deterministic():
    a, b = rec(), rec()
    assert [c.key for _, c in a.picks] == [c.key for _, c in b.picks]


def test_impossible_budget_explains_itself():
    r = rec(filters={"budget": 20})
    assert r.picks == [] and any("Nothing fits" in n for n in r.notes)


def test_eggitarian_allows_egg_not_meat():
    egg = next(d for d in CAT.dishes() if d["diet"] == "egg")
    meat = next(d for d in CAT.dishes() if d["diet"] == "nonveg")
    assert is_safe(egg, "egg", []) and not is_safe(meat, "egg", [])


def test_protein_grams_are_not_a_budget():
    assert parse_query("i need a meal of 100 gram protein") == {"proteinTarget": 100, "highProtein": True}
    assert parse_query("protein 40g dinner under 200") == {"proteinTarget": 40, "highProtein": True, "budget": 200, "meal": "dinner"}
    assert parse_query("500 calories lunch ₹120") == {"budget": 120, "meal": "lunch"}


def test_unreachable_protein_target_is_explained():
    r = rec(diet="veg", filters={"budget": 300, "proteinTarget": 100, "highProtein": True})
    assert r.picks and any("reaches 100 g" in n for n in r.notes)
    assert r.picks[2][1].protein == max(c.protein for _, c in r.picks)


def test_reachable_protein_target_cheapest_first():
    r = rec(diet="veg", filters={"budget": 300, "proteinTarget": 40, "highProtein": True})
    assert all(c.protein >= 40 for _, c in r.picks)
