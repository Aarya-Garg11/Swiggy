"""Pydantic request/response models. JSON uses camelCase; Python uses snake_case."""
from __future__ import annotations

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator
from pydantic.alias_generators import to_camel

Diet = Literal["veg", "egg", "nonveg", "jain", "vegan"]


class Schema(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


# ── Catalog ────────────────────────────────────────────────────
class RestaurantOut(Schema):
    id: str
    name: str
    cuisine: str
    tagline: str
    rating: float
    eta: int = Field(description="Minutes to deliver")
    distance_km: float
    delivery_fee: int
    student_discount: int = Field(description="Percent off for verified students")
    late_night: bool
    is_store: bool
    hue: str
    emoji: str


class ItemOut(Schema):
    id: str
    r: str = Field(description="Restaurant id")
    kind: Literal["dish", "care", "bundle"]
    name: str
    price: int
    diet: str | None = None
    jain: bool = False
    vegan: bool = False
    fasting: bool = False
    allergens: list[str] = []
    protein: int | None = Field(None, description="Estimated grams")
    kcal: int | None = Field(None, description="Estimated")
    tags: list[str] = []
    course: str | None = None
    desc: str = ""
    cat: str | None = None
    worth: int | None = None
    contents: list[str] | None = None
    emoji: str | None = None


class CouponOut(Schema):
    code: str
    type: Literal["percent", "flat", "freeDelivery"]
    value: int | None = None
    max_discount: int | None = None
    min_order: int
    student_only: bool
    restaurant_id: str | None = None
    title: str
    note: str


class CatalogOut(Schema):
    restaurants: list[RestaurantOut]
    care_store: RestaurantOut
    dishes: list[ItemOut]
    care_items: list[ItemOut]
    coupons: list[CouponOut]
    diets: list[dict]
    allergens: list[str]
    fasts: list[dict]
    blocks: list[str]
    mess_tiers: list[dict]
    mess_menu: dict
    mess_slots: dict


# ── Auth & profile ─────────────────────────────────────────────
class OtpRequest(Schema):
    email: EmailStr


class OtpRequestOut(Schema):
    sent: bool
    student_domain: bool = Field(description="True for .ac.in / .edu / .edu.in addresses")
    demo_code: str = Field(description="Prototype only: the simulated verification code")


class VerifyRequest(Schema):
    email: EmailStr
    code: str | None = Field(None, description="Verification code; omit to continue without student verification")


class ProfileUpdate(Schema):
    name: str | None = Field(None, max_length=60)
    diet: Diet | None = None
    allergies: list[str] | None = None
    fasting: list[str] | None = None
    block: str | None = Field(None, max_length=60)
    weekly_budget: int | None = Field(None, ge=0, le=100000)
    show_all: bool | None = None
    comfort_care: bool | None = None
    exam_mode: bool | None = None
    onboarded: bool | None = None


class FastingToday(Schema):
    value: bool | None = Field(description="true/false for today only; null = follow profile schedule")


# ── Cart & bill ────────────────────────────────────────────────
class Line(Schema):
    id: str
    qty: int = Field(ge=1, le=50)


class CartSet(Schema):
    restaurant_id: str
    lines: list[Line] = []
    coupon_code: str | None = "auto"
    join_group_id: str | None = None
    discreet: bool | None = None


class CartItemChange(Schema):
    item_id: str
    delta: int = Field(description="+1 to add, -1 to remove")
    replace: bool = Field(False, description="Start a new cart if the item is from another restaurant")


class CartPatch(Schema):
    coupon_code: str | None = Field("unchanged", description="'auto', a code, null (no coupon)")
    use_points: bool | None = None
    discreet: bool | None = None


class BillRowOut(Schema):
    id: str
    qty: int
    unit: int
    line: int
    original: int


class CouponOptionOut(Schema):
    code: str
    eligible: bool
    reason: str
    discount: int
    delivery_waived: int


class BillOut(Schema):
    rows: list[BillRowOut]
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
    coupon_options: list[CouponOptionOut]


class CartOut(Schema):
    restaurant_id: str | None
    lines: list[Line]
    coupon_code: str | None
    use_points: bool
    discreet: bool
    join_group_id: str | None
    join_group_closed: bool = False
    bill: BillOut | None


# ── State pieces ───────────────────────────────────────────────
class ProfileOut(Schema):
    onboarded: bool
    email: str
    verified: bool
    name: str
    diet: str
    allergies: list[str]
    fasting: list[str]
    block: str
    weekly_budget: int
    show_all: bool
    comfort_care: bool
    exam_mode: bool


class OrderOut(Schema):
    id: str
    restaurant_id: str
    items: list[Line]
    original_total: int
    item_total: int
    coupon_code: str | None
    coupon_discount: int
    delivery_fee: int
    delivery_paid: int
    points_used: int
    points_discount: int
    total: int
    points_earned: int
    placed_at: int = Field(description="Epoch milliseconds")
    kind_care: bool
    discreet: bool
    joined_group_id: str | None
    sample: bool


class PointsEntryOut(Schema):
    id: int
    label: str
    delta: int
    at: int
    sample: bool


class PointsOut(Schema):
    balance: int
    history: list[PointsEntryOut]


class MessOut(Schema):
    diet: str
    tier: str
    start_date: str
    days: int
    skips: list[str]
    lunch_slot: int
    dinner_slot: int
    renewed: int
    block: str
    bill: dict


class ParticipantOut(Schema):
    label: str
    host: bool
    me: bool
    amount: int | None = None
    items: int | None = None


class GroupOut(Schema):
    id: str
    order_id: str | None
    restaurant_id: str
    host_label: str
    distance_m: int
    opened_at: int
    expires_at: int
    base_fee: int
    host_paid: int
    closed: bool
    participants: list[ParticipantOut]


class DerivedOut(Schema):
    spent: int
    budget: int
    left: int
    days_left: int
    per_day: int
    completed: int
    unlock_at: int
    unlocked: bool
    is_student: bool
    is_fasting: bool
    fasting_scheduled: bool


class NutritionOut(Schema):
    score: dict
    nudges: list[dict]
    log: list[dict]


class AppState(Schema):
    """Everything the app needs for one student, recomputed by the server."""

    profile: ProfileOut
    derived: DerivedOut
    cart: CartOut
    orders: list[OrderOut]
    points: PointsOut
    mess: MessOut | None
    groups: list[GroupOut] = Field(description="Shared orders you host")
    nearby: list[GroupOut] = Field(description="Open shared orders from other students")
    rewards_config: dict
    streak_claimed: bool
    nutrition: NutritionOut
    toast: str | None = Field(None, description="Optional message for the UI")


class AuthOut(Schema):
    token: str
    state: AppState


class OrderPlacedOut(Schema):
    order_id: str
    state: AppState


# ── Recommender ────────────────────────────────────────────────
class RecommendFilters(Schema):
    budget: int | None = Field(None, ge=0, le=5000)
    diet: Diet | None = None
    high_protein: bool = False
    protein_target: int | None = Field(None, ge=1, le=300, description="Grams of protein wanted in the meal")
    healthy: bool = False
    spicy: bool = False
    quick: bool = False
    fasting: bool = False
    cuisine: str = "Any"
    meal: str | None = None


class RecommendRequest(Schema):
    text: str | None = Field(None, max_length=300, examples=["₹150 lunch, high protein"])
    filters: RecommendFilters = RecommendFilters()


class ComboOut(Schema):
    key: str
    restaurant_id: str
    item_ids: list[str]
    bill: BillOut
    protein: int
    kcal: int
    unsafe: bool


class PickOut(Schema):
    kind: Literal["value", "healthy", "filling"]
    combo: ComboOut


class RecommendOut(Schema):
    filters: RecommendFilters
    understood: str
    reply: str
    cap: int
    picks: list[PickOut]
    under: list[ComboOut]
    notes: list[str]


# ── Mess / Together / Rewards ──────────────────────────────────
class MessSubscribe(Schema):
    diet: Literal["veg", "nonveg", "jain"]
    tier: Literal["basic", "standard", "premium"]
    lunch_slot: int = Field(1, ge=0, le=2)
    dinner_slot: int = Field(1, ge=0, le=2)
    skips: list[date] = []


class MessPatch(Schema):
    lunch_slot: int | None = Field(None, ge=0, le=2)
    dinner_slot: int | None = Field(None, ge=0, le=2)


class SimulateJoin(Schema):
    block: str = Field(max_length=60)
    lines: list[Line] = Field(default_factory=list, description="What the simulated student orders")

    @field_validator("block")
    @classmethod
    def no_personal_info(cls, v: str) -> str:
        return v.strip()


class RewardsConfigPatch(Schema):
    healthy_streak_bonus: int | None = Field(None, ge=0, le=10000, alias="healthyStreakBonus")
    healthy_streak_days: int | None = Field(None, ge=1, le=14, alias="healthyStreakDays")
    mess_renewal_bonus: int | None = Field(None, ge=0, le=10000, alias="messRenewalBonus")
    order_together_host_bonus: int | None = Field(None, ge=0, le=10000, alias="orderTogetherHostBonus")
    unlock_after_orders: int | None = Field(None, ge=1, le=10, alias="unlockAfterOrders")
