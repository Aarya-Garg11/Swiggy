"""SQLAlchemy ORM models (PostgreSQL)."""
from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


# ── Catalog ────────────────────────────────────────────────────
class Restaurant(Base):
    __tablename__ = "restaurants"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    cuisine: Mapped[str] = mapped_column(String(40))
    tagline: Mapped[str] = mapped_column(String(160))
    rating: Mapped[float] = mapped_column(Float)
    eta: Mapped[int] = mapped_column(Integer)
    distance_km: Mapped[float] = mapped_column(Float)
    delivery_fee: Mapped[int] = mapped_column(Integer)
    student_discount: Mapped[int] = mapped_column(Integer, default=0)
    late_night: Mapped[bool] = mapped_column(Boolean, default=False)
    is_store: Mapped[bool] = mapped_column(Boolean, default=False)
    hue: Mapped[str] = mapped_column(String(80), default="")
    emoji: Mapped[str] = mapped_column(String(8), default="")

    items: Mapped[list[Item]] = relationship(back_populates="restaurant")


class Item(Base):
    """A menu dish, a partner-store care product, or a care bundle."""

    __tablename__ = "items"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    restaurant_id: Mapped[str] = mapped_column(ForeignKey("restaurants.id"), index=True)
    kind: Mapped[str] = mapped_column(String(10), default="dish")  # dish | care | bundle
    name: Mapped[str] = mapped_column(String(160))
    price: Mapped[int] = mapped_column(Integer)
    diet: Mapped[str | None] = mapped_column(String(10))  # veg | egg | nonveg
    jain: Mapped[bool] = mapped_column(Boolean, default=False)
    vegan: Mapped[bool] = mapped_column(Boolean, default=False)
    fasting: Mapped[bool] = mapped_column(Boolean, default=False)
    allergens: Mapped[list[str]] = mapped_column(JSONB, default=list)
    protein: Mapped[int | None] = mapped_column(Integer)
    kcal: Mapped[int | None] = mapped_column(Integer)
    tags: Mapped[list[str]] = mapped_column(JSONB, default=list)
    course: Mapped[str | None] = mapped_column(String(10))
    description: Mapped[str] = mapped_column(Text, default="")
    cat: Mapped[str | None] = mapped_column(String(20))
    worth: Mapped[int | None] = mapped_column(Integer)
    contents: Mapped[list[str] | None] = mapped_column(JSONB)
    emoji: Mapped[str | None] = mapped_column(String(8))

    restaurant: Mapped[Restaurant] = relationship(back_populates="items")


class Coupon(Base):
    __tablename__ = "coupons"

    code: Mapped[str] = mapped_column(String(20), primary_key=True)
    type: Mapped[str] = mapped_column(String(20))  # percent | flat | freeDelivery
    value: Mapped[int | None] = mapped_column(Integer)
    max_discount: Mapped[int | None] = mapped_column(Integer)
    min_order: Mapped[int] = mapped_column(Integer, default=0)
    student_only: Mapped[bool] = mapped_column(Boolean, default=False)
    restaurant_id: Mapped[str | None] = mapped_column(ForeignKey("restaurants.id"))
    title: Mapped[str] = mapped_column(String(120))
    note: Mapped[str] = mapped_column(String(160))
    position: Mapped[int] = mapped_column(Integer, default=0)  # tie-break order for "best coupon"


class AppSetting(Base):
    """Key/value settings, e.g. the configurable rewards rules."""

    __tablename__ = "app_settings"

    key: Mapped[str] = mapped_column(String(40), primary_key=True)
    value: Mapped[dict] = mapped_column(JSONB)


# ── Students ───────────────────────────────────────────────────
class Student(Base):
    __tablename__ = "students"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    verified: Mapped[bool] = mapped_column(Boolean, default=False)
    onboarded: Mapped[bool] = mapped_column(Boolean, default=False)
    name: Mapped[str] = mapped_column(String(60), default="")
    diet: Mapped[str] = mapped_column(String(10), default="veg")
    allergies: Mapped[list[str]] = mapped_column(JSONB, default=list)
    fasting: Mapped[list[str]] = mapped_column(JSONB, default=list)
    block: Mapped[str] = mapped_column(String(60), default="Hostel B")
    weekly_budget: Mapped[int] = mapped_column(Integer, default=1200)
    show_all: Mapped[bool] = mapped_column(Boolean, default=False)
    comfort_care: Mapped[bool] = mapped_column(Boolean, default=False)
    exam_mode: Mapped[bool] = mapped_column(Boolean, default=False)
    fasting_override_date: Mapped[date | None] = mapped_column(Date)
    fasting_override_value: Mapped[bool | None] = mapped_column(Boolean)
    streak_claimed_week: Mapped[date | None] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AuthSession(Base):
    __tablename__ = "auth_sessions"

    token: Mapped[str] = mapped_column(String(64), primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Cart(Base):
    __tablename__ = "carts"

    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), primary_key=True)
    restaurant_id: Mapped[str | None] = mapped_column(ForeignKey("restaurants.id"))
    coupon_code: Mapped[str | None] = mapped_column(String(20), default="auto")  # 'auto', a code, or None (no coupon)
    use_points: Mapped[bool] = mapped_column(Boolean, default=False)
    discreet: Mapped[bool] = mapped_column(Boolean, default=True)
    join_group_id: Mapped[str | None] = mapped_column(String(20))
    lines: Mapped[list[dict]] = mapped_column(JSONB, default=list)  # [{"id": item_id, "qty": n}]


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True)
    restaurant_id: Mapped[str] = mapped_column(ForeignKey("restaurants.id"))
    lines: Mapped[list[dict]] = mapped_column(JSONB)
    original_total: Mapped[int] = mapped_column(Integer)
    item_total: Mapped[int] = mapped_column(Integer)
    coupon_code: Mapped[str | None] = mapped_column(String(20))
    coupon_discount: Mapped[int] = mapped_column(Integer, default=0)
    delivery_fee: Mapped[int] = mapped_column(Integer, default=0)
    delivery_paid: Mapped[int] = mapped_column(Integer, default=0)
    points_used: Mapped[int] = mapped_column(Integer, default=0)
    points_discount: Mapped[int] = mapped_column(Integer, default=0)
    total: Mapped[int] = mapped_column(Integer)
    points_earned: Mapped[int] = mapped_column(Integer, default=0)
    kind_care: Mapped[bool] = mapped_column(Boolean, default=False)
    discreet: Mapped[bool] = mapped_column(Boolean, default=False)
    joined_group_id: Mapped[str | None] = mapped_column(String(20))
    sample: Mapped[bool] = mapped_column(Boolean, default=False)
    placed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)


class PointsEntry(Base):
    __tablename__ = "points_ledger"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(160))
    delta: Mapped[int] = mapped_column(Integer)
    sample: Mapped[bool] = mapped_column(Boolean, default=False)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class MessPlan(Base):
    __tablename__ = "mess_plans"

    student_id: Mapped[int] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), primary_key=True)
    diet: Mapped[str] = mapped_column(String(10))
    tier: Mapped[str] = mapped_column(String(10))
    start_date: Mapped[date] = mapped_column(Date)
    days: Mapped[int] = mapped_column(Integer, default=30)
    lunch_slot: Mapped[int] = mapped_column(Integer, default=1)
    dinner_slot: Mapped[int] = mapped_column(Integer, default=1)
    renewed: Mapped[int] = mapped_column(Integer, default=0)
    block: Mapped[str] = mapped_column(String(60))
    skips: Mapped[list[str]] = mapped_column(JSONB, default=list)  # ISO dates


# ── Order Together ─────────────────────────────────────────────
class Group(Base):
    """A shared delivery. host_student_id is None for simulated nearby students;
    audience_student_id limits a simulated group to the student it was made for."""

    __tablename__ = "together_groups"

    id: Mapped[str] = mapped_column(String(20), primary_key=True)
    restaurant_id: Mapped[str] = mapped_column(ForeignKey("restaurants.id"))
    host_student_id: Mapped[int | None] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True)
    audience_student_id: Mapped[int | None] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"), index=True)
    order_id: Mapped[str | None] = mapped_column(String(20))
    host_label: Mapped[str] = mapped_column(String(80))
    distance_m: Mapped[int] = mapped_column(Integer, default=260)
    base_fee: Mapped[int] = mapped_column(Integer)
    host_paid: Mapped[int] = mapped_column(Integer, default=0)
    opened_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    closed: Mapped[bool] = mapped_column(Boolean, default=False)

    participants: Mapped[list[Participant]] = relationship(
        back_populates="group", order_by="Participant.id", cascade="all, delete-orphan"
    )


class Participant(Base):
    __tablename__ = "together_participants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    group_id: Mapped[str] = mapped_column(ForeignKey("together_groups.id", ondelete="CASCADE"), index=True)
    student_id: Mapped[int | None] = mapped_column(ForeignKey("students.id", ondelete="CASCADE"))
    label: Mapped[str] = mapped_column(String(80))  # only "A student from <block>" — never names
    is_host: Mapped[bool] = mapped_column(Boolean, default=False)
    amount: Mapped[int | None] = mapped_column(Integer)
    items_count: Mapped[int | None] = mapped_column(Integer)

    group: Mapped[Group] = relationship(back_populates="participants")
