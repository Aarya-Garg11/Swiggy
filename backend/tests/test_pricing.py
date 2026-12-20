"""Price, coupon, delivery-split and points rules (no database needed)."""
import pytest

from app.services.catalog import catalog_from_seed
from app.services.pricing import (
    DEFAULT_REWARDS, compute_bill, evaluate_coupon, points_for_order, points_redemption, points_to_rupees, split_fee, unit_price,
)

CAT = catalog_from_seed()


def item(i):
    return CAT.item(i)


def rest(r):
    return CAT.restaurant(r)


@pytest.mark.parametrize("price,pct,expected", [(45, 10, 41), (20, 10, 18), (129, 10, 116), (139, 10, 125), (179, 5, 170)])
def test_student_price_rounds_half_up(price, pct, expected):
    assert unit_price({"price": price}, {"student_discount": pct}, True) == expected


def test_non_students_pay_menu_price():
    assert unit_price(item("d302"), rest("r3"), False) == 129


@pytest.mark.parametrize("ways,share", [(1, 40), (2, 20), (3, 13), (4, 10)])
def test_delivery_fee_split_matches_spec(ways, share):
    assert split_fee(40, ways) == share


def test_split_rounds_half_up():
    assert split_fee(25, 2) == 13


@pytest.mark.parametrize("value,points", [(200, 20), (129, 12), (9, 0), (0, 0), (-5, 0)])
def test_points_earned_is_value_over_10_rounded_down(value, points):
    assert points_for_order(value) == points


def test_points_value():
    assert points_to_rupees(20) == 2
    assert points_to_rupees(19) == 1.9


def test_redemption_uses_whole_rupee_blocks_and_never_exceeds_bill():
    assert points_redemption(True, 125, 500) == (120, 12)
    assert points_redemption(True, 5000, 80) == (800, 80)
    assert points_redemption(False, 500, 80) == (0, 0)


def ctx(item_total, rid="r3", student=True, fee=30):
    return dict(item_total=item_total, restaurant_id=rid, is_student=student, delivery_fee=fee, catalog=CAT)


def coupon(code):
    return next(c for c in CAT.coupons if c["code"] == code)


def test_student_only_coupon_needs_verification():
    r = evaluate_coupon(coupon("CAMPUS20"), **ctx(150, student=False))
    assert not r.eligible and "Verify" in r.reason


def test_percent_coupon_is_capped():
    assert evaluate_coupon(coupon("CAMPUS20"), **ctx(500)).discount == 40
    assert evaluate_coupon(coupon("CAMPUS20"), **ctx(116)).discount == 23  # floor(23.2)


def test_min_order_reason_says_how_much_more():
    r = evaluate_coupon(coupon("FLAT30"), **ctx(125))
    assert not r.eligible and r.reason == "Add ₹24 more to unlock"


def test_restaurant_only_coupon():
    assert not evaluate_coupon(coupon("GREEN25"), **ctx(200, rid="r3")).eligible
    assert evaluate_coupon(coupon("GREEN25"), **ctx(200, rid="r6", fee=35)).discount == 50


def test_free_delivery_waives_fee():
    r = evaluate_coupon(coupon("FREEDEL"), **ctx(116))
    assert r.eligible and r.discount == 0 and r.delivery_waived == 30


def test_bill_auto_picks_best_coupon():
    # Jain Paneer Masala at a student price of ₹125: CAMPUS20 (₹25) beats FREEDEL (₹25 delivery)? Tie → first coupon wins.
    bill = compute_bill(CAT, lines=[{"id": "d202", "qty": 1}], restaurant_id="r2", is_student=True)
    assert (bill.item_total, bill.coupon_code, bill.coupon_discount, bill.delivery_paid, bill.total) == (125, "CAMPUS20", 25, 25, 125)
    assert bill.total_savings == 139 + 25 - 125
    assert bill.points_earned == 12


def test_bill_matches_sample_order_receipt():
    bill = compute_bill(CAT, lines=[{"id": "d302", "qty": 1}], restaurant_id="r3", is_student=True, coupon_code="CAMPUS20")
    assert (bill.original_total, bill.item_total, bill.coupon_discount, bill.total) == (129, 116, 23, 123)


def test_ineligible_chosen_coupon_is_not_applied():
    bill = compute_bill(CAT, lines=[{"id": "d702", "qty": 1}], restaurant_id="r7", is_student=True, coupon_code="SAVE15")
    assert bill.coupon_code is None and bill.coupon_discount == 0


def test_points_only_apply_when_unlocked():
    args = dict(lines=[{"id": "d202", "qty": 1}], restaurant_id="r2", is_student=True, use_points=True, points_balance=200)
    assert compute_bill(CAT, **args, points_unlocked=False).points_used == 0
    unlocked = compute_bill(CAT, **args, points_unlocked=True)
    assert (unlocked.points_used, unlocked.points_discount, unlocked.total) == (200, 20, 105)
    assert unlocked.points_earned == points_for_order(105, DEFAULT_REWARDS)


def test_split_delivery_in_bill():
    bill = compute_bill(CAT, lines=[{"id": "d501", "qty": 1}], restaurant_id="r5", is_student=True, coupon_code=None, split_ways=3)
    assert bill.delivery_fee == 40 and bill.delivery_paid == 13
