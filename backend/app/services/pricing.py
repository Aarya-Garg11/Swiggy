"""Deterministic price, coupon, delivery-split and points math.

All rupee amounts are whole integers. Rounding matches the original app:
"round half up" (₹40.5 → ₹41), and percentage discounts round down.
Nothing here is ever estimated by an AI model.
"""
from __future__ import annotations

from dataclasses import asdict, dataclass, field

from .catalog import Catalog

DEFAULT_REWARDS = {
    "rupeesPerPoint": 10,  # earn 1 point per ₹10 of order value, rounded down
    "pointsPerRupee": 10,  # 10 points = ₹1, i.e. 1 point = ₹0.10
    "unlockAfterOrders": 5,
    "healthyStreakDays": 5,
    "healthyStreakBonus": 50,
    "messRenewalBonus": 100,
    "orderTogetherHostBonus": 15,
}


def round_half_up_div(numerator: int, denominator: int) -> int:
    """Integer division rounded half up, for non-negative values (no float error)."""
    return (2 * numerator + denominator) // (2 * denominator)


def unit_price(item: dict, restaurant: dict | None, is_student: bool) -> int:
    """Price before coupons: verified students get the restaurant's student discount."""
    pct = (restaurant or {}).get("student_discount", 0) if is_student else 0
    return round_half_up_div(item["price"] * (100 - pct), 100)


def split_fee(fee: int, ways: int) -> int:
    """Equal split to the nearest rupee: ₹40 → ₹20 → ₹13."""
    return round_half_up_div(fee, max(1, ways))


def points_for_order(order_value: int, config: dict = DEFAULT_REWARDS) -> int:
    """Earning: points = order value / 10, rounded down. ₹200 → 20 points."""
    return max(0, order_value) // config["rupeesPerPoint"]


def points_to_rupees(points: int, config: dict = DEFAULT_REWARDS) -> float:
    """Value: rupees = points / 10. 20 points → ₹2."""
    return points / config["pointsPerRupee"]


def points_redemption(use: bool, balance: int, payable: int, config: dict = DEFAULT_REWARDS) -> tuple[int, int]:
    """Points are redeemed in whole-rupee blocks (10 points = ₹1), never more than the bill.
    Returns (points_used, rupee_discount)."""
    if not use or balance <= 0 or payable <= 0:
        return 0, 0
    rupees = min(balance // config["pointsPerRupee"], payable)
    return rupees * config["pointsPerRupee"], rupees


@dataclass
class CouponResult:
    code: str
    eligible: bool
    reason: str
    discount: int
    delivery_waived: int


def evaluate_coupon(coupon: dict | None, *, item_total: int, restaurant_id: str, is_student: bool, delivery_fee: int, catalog: Catalog) -> CouponResult:
    if coupon is None:
        return CouponResult("", False, "No coupon", 0, 0)
    code = coupon["code"]
    if coupon["student_only"] and not is_student:
        return CouponResult(code, False, "Verify your college email to unlock", 0, 0)
    if coupon["restaurant_id"] and coupon["restaurant_id"] != restaurant_id:
        name = (catalog.restaurant(coupon["restaurant_id"]) or {}).get("name", "another restaurant")
        return CouponResult(code, False, f"Only at {name}", 0, 0)
    if item_total < coupon["min_order"]:
        return CouponResult(code, False, f"Add ₹{coupon['min_order'] - item_total} more to unlock", 0, 0)
    if coupon["type"] == "percent":
        discount = (item_total * coupon["value"]) // 100
        if coupon["max_discount"] is not None:
            discount = min(discount, coupon["max_discount"])
        return CouponResult(code, True, "", discount, 0)
    if coupon["type"] == "flat":
        return CouponResult(code, True, "", min(coupon["value"], item_total), 0)
    if coupon["type"] == "freeDelivery":
        return CouponResult(code, True, "", 0, delivery_fee)
    return CouponResult(code, False, "Unknown coupon", 0, 0)


@dataclass
class BillRow:
    id: str
    qty: int
    unit: int
    line: int
    original: int


@dataclass
class Bill:
    rows: list[BillRow]
    original_total: int
    item_total: int
    student_savings: int
    delivery_fee: int
    coupon_code: str | None
    coupon_discount: int
    delivery_waived: int
    delivery_paid: int
    split_ways: int
    before_points: int
    points_used: int
    points_discount: int
    total: int
    total_savings: int
    points_earned: int
    coupon_options: list[CouponResult] = field(default_factory=list)

    def to_dict(self) -> dict:
        return asdict(self)


def compute_bill(
    catalog: Catalog,
    *,
    lines: list[dict],
    restaurant_id: str,
    is_student: bool,
    coupon_code: str | None = "auto",
    split_ways: int = 1,
    use_points: bool = False,
    points_balance: int = 0,
    points_unlocked: bool = False,
    config: dict = DEFAULT_REWARDS,
) -> Bill:
    """Full bill for a cart. coupon_code: 'auto' = best eligible, a code, or None = no coupon."""
    restaurant = catalog.restaurant(restaurant_id)
    rows: list[BillRow] = []
    for line in lines:
        item = catalog.item(line["id"])
        if item is None or line["qty"] <= 0:
            continue
        unit = unit_price(item, restaurant, is_student)
        rows.append(BillRow(item["id"], line["qty"], unit, unit * line["qty"], item["price"] * line["qty"]))

    original_total = sum(r.original for r in rows)
    item_total = sum(r.line for r in rows)
    delivery_fee = restaurant["delivery_fee"] if restaurant else 0
    ctx = dict(item_total=item_total, restaurant_id=restaurant_id, is_student=is_student, delivery_fee=delivery_fee, catalog=catalog)

    options = [evaluate_coupon(c, **ctx) for c in catalog.coupons]
    if coupon_code == "auto":
        best, best_save = None, 0
        for opt in options:  # ties keep the first coupon in catalog order
            save = opt.discount + opt.delivery_waived
            if opt.eligible and save > best_save:
                best, best_save = opt, save
        chosen = best
    elif coupon_code:
        chosen = next((o for o in options if o.code == coupon_code and o.eligible), None)
    else:
        chosen = None

    coupon_discount = chosen.discount if chosen else 0
    delivery_waived = chosen.delivery_waived if chosen else 0
    delivery_paid = split_fee(delivery_fee - delivery_waived, split_ways)
    before_points = item_total - coupon_discount + delivery_paid
    points_used, points_discount = points_redemption(use_points and points_unlocked, points_balance, before_points, config)
    total = before_points - points_discount
    return Bill(
        rows=rows, original_total=original_total, item_total=item_total, student_savings=original_total - item_total,
        delivery_fee=delivery_fee, coupon_code=chosen.code if chosen else None, coupon_discount=coupon_discount,
        delivery_waived=delivery_waived, delivery_paid=delivery_paid, split_ways=split_ways, before_points=before_points,
        points_used=points_used, points_discount=points_discount, total=total,
        total_savings=original_total + delivery_fee - total, points_earned=points_for_order(total, config),
        coupon_options=options,
    )
