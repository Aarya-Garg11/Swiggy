"""Create tables, sync the sample catalog, and seed per-student demo data."""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from . import models
from .db import Base
from .services.catalog import invalidate_catalog, load_seed
from .services.pricing import DEFAULT_REWARDS


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def local_week_start(now: datetime | None = None) -> datetime:
    """Monday 00:00 in the server's local time zone, as an aware datetime."""
    local = (now or now_utc()).astimezone()
    monday = (local - timedelta(days=local.weekday())).replace(hour=0, minute=0, second=0, microsecond=0)
    return monday


def init_db(engine) -> None:
    Base.metadata.create_all(engine)


def sync_catalog(db: Session) -> None:
    """Upsert restaurants, items and coupons from seed_data.json (sample data)."""
    data = load_seed()
    for r in [*data["restaurants"], data["care_store"]]:
        db.merge(models.Restaurant(
            id=r["id"], name=r["name"], cuisine=r["cuisine"], tagline=r["tagline"], rating=r["rating"], eta=r["eta"],
            distance_km=r["distanceKm"], delivery_fee=r["deliveryFee"], student_discount=r.get("studentDiscount", 0),
            late_night=r.get("lateNight", False), is_store=r.get("isStore", False), hue=r.get("hue", ""), emoji=r.get("emoji", ""),
        ))
    db.flush()
    for d in data["dishes"]:
        db.merge(models.Item(
            id=d["id"], restaurant_id=d["r"], kind="dish", name=d["name"], price=d["price"], diet=d["diet"],
            jain=d["jain"], vegan=d["vegan"], fasting=d["fasting"], allergens=d["allergens"], protein=d["protein"],
            kcal=d["kcal"], tags=d["tags"], course=d["course"], description=d.get("desc", ""),
        ))
    for c in data["care_items"]:
        db.merge(models.Item(
            id=c["id"], restaurant_id=c["r"], kind=c["kind"], name=c["name"], price=c["price"], diet=c.get("diet"),
            jain=c.get("jain", False), vegan=c.get("vegan", False), fasting=False, allergens=c.get("allergens", []),
            tags=[], course=None, description=c.get("desc", ""), cat=c.get("cat"), worth=c.get("worth"),
            contents=c.get("contents"), emoji=c.get("emoji"),
        ))
    for pos, c in enumerate(data["coupons"]):
        db.merge(models.Coupon(
            code=c["code"], type=c["type"], value=c.get("value"), max_discount=c.get("maxDiscount"), min_order=c["minOrder"],
            student_only=c.get("studentOnly", False), restaurant_id=c.get("restaurantId"), title=c["title"], note=c["note"], position=pos,
        ))
    if db.get(models.AppSetting, "rewards") is None:
        db.add(models.AppSetting(key="rewards", value=dict(DEFAULT_REWARDS)))
    db.commit()
    invalidate_catalog()


def seed_student_demo(db: Session, student: models.Student) -> None:
    """Two sample past orders this week (so the demo starts at "2 of 5 orders") + nearby shared orders."""
    now = now_utc()
    ws = local_week_start(now)
    samples = [
        dict(key="s1", restaurant_id="r3", lines=[{"id": "d302", "qty": 1}], original_total=129, item_total=116, coupon_code="CAMPUS20",
             coupon_discount=23, delivery_fee=30, delivery_paid=30, total=123, points_earned=12, days_ago=4, label="Wrap Station"),
        dict(key="s2", restaurant_id="r7", lines=[{"id": "d702", "qty": 1}, {"id": "d705", "qty": 1}], original_total=65, item_total=59,
             coupon_code=None, coupon_discount=0, delivery_fee=20, delivery_paid=20, total=79, points_earned=7, days_ago=3, label="Chai & Poha Point"),
    ]
    for i, s in enumerate(samples):
        placed = max(now - timedelta(days=s["days_ago"]), ws + timedelta(hours=i + 1))
        db.add(models.Order(
            id=f"{s['key']}-{student.id}", student_id=student.id, restaurant_id=s["restaurant_id"], lines=s["lines"],
            original_total=s["original_total"], item_total=s["item_total"], coupon_code=s["coupon_code"], coupon_discount=s["coupon_discount"],
            delivery_fee=s["delivery_fee"], delivery_paid=s["delivery_paid"], total=s["total"], points_earned=s["points_earned"],
            sample=True, placed_at=placed,
        ))
        db.add(models.PointsEntry(student_id=student.id, label=f"Order at {s['label']}", delta=s["points_earned"], sample=True, at=placed))
    db.add(models.Cart(student_id=student.id))
    refresh_nearby(db, student)


NEARBY_TEMPLATE = [
    # restaurant, host block, distance (m), minutes open so far, minutes left, base fee, extra joiners
    ("r5", "Hostel C", 180, 3, 7, 40, []),
    ("r4", "Sunrise PG", 420, 5, 5, 25, ["Hostel A"]),
    ("r6", "Hostel A", 300, 1, 9, 35, []),
    ("r1", "Green Park PG", 760, 2, 8, 30, []),
]


def refresh_nearby(db: Session, student: models.Student) -> None:
    """Replace this student's simulated nearby shared orders with fresh ones."""
    db.execute(delete(models.Group).where(models.Group.audience_student_id == student.id, models.Group.host_student_id.is_(None)))
    now = now_utc()
    for rid, block, dist, opened, left, fee, joiners in NEARBY_TEMPLATE:
        g = models.Group(
            id="n" + secrets.token_hex(4), restaurant_id=rid, host_student_id=None, audience_student_id=student.id,
            host_label=f"A student from {block}", distance_m=dist, base_fee=fee, opened_at=now - timedelta(minutes=opened),
            expires_at=now + timedelta(minutes=left),
        )
        g.participants.append(models.Participant(label=f"A student from {block}", is_host=True))
        for j in joiners:
            g.participants.append(models.Participant(label=f"A student from {j}"))
        db.add(g)


def reset_student(db: Session, student: models.Student) -> None:
    """Demo reset: wipe this student's data and start again from sign-up."""
    sid = student.id
    for model, col in [(models.Order, models.Order.student_id), (models.PointsEntry, models.PointsEntry.student_id),
                       (models.MessPlan, models.MessPlan.student_id), (models.Cart, models.Cart.student_id)]:
        db.execute(delete(model).where(col == sid))
    db.execute(delete(models.Participant).where(models.Participant.student_id == sid))
    for g in db.scalars(select(models.Group).where((models.Group.host_student_id == sid) | (models.Group.audience_student_id == sid))):
        db.delete(g)
    db.flush()
    for field, value in dict(onboarded=False, name="", diet="veg", allergies=[], fasting=[], block="Hostel B", weekly_budget=1200,
                             show_all=False, comfort_care=False, exam_mode=False, fasting_override_date=None,
                             fasting_override_value=None, streak_claimed_week=None).items():
        setattr(student, field, value)
    seed_student_demo(db, student)
