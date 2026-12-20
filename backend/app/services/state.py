"""Builds the full AppState for one student from PostgreSQL."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import models
from ..seed import local_week_start, now_utc, refresh_nearby
from .catalog import Catalog, get_catalog
from .mess import mess_bill
from .nutrition import meal_log, nudges, weekly_score
from .pricing import DEFAULT_REWARDS, compute_bill
from .safety import is_fasting_today, is_scheduled_fast


def ms(dt: datetime) -> int:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return int(dt.timestamp() * 1000)


def rewards_config(db: Session) -> dict:
    row = db.get(models.AppSetting, "rewards")
    return {**DEFAULT_REWARDS, **(row.value if row else {})}


def points_balance(db: Session, student_id: int) -> int:
    return int(db.scalar(select(func.coalesce(func.sum(models.PointsEntry.delta), 0)).where(models.PointsEntry.student_id == student_id)))


def completed_orders(db: Session, student_id: int) -> int:
    return int(db.scalar(select(func.count()).select_from(models.Order).where(models.Order.student_id == student_id)))


def get_cart(db: Session, student: models.Student) -> models.Cart:
    cart = db.get(models.Cart, student.id)
    if cart is None:
        cart = models.Cart(student_id=student.id, lines=[])
        db.add(cart)
        db.flush()
    return cart


def live_group(db: Session, group_id: str | None) -> models.Group | None:
    if not group_id:
        return None
    g = db.get(models.Group, group_id)
    if g is None or g.closed or g.expires_at <= now_utc():
        return None
    return g


def today_local():
    return now_utc().astimezone().date()


def fasting_now(s: models.Student) -> bool:
    return is_fasting_today(s.fasting or [], s.fasting_override_date, s.fasting_override_value, today_local())


def cart_bill(db: Session, catalog: Catalog, student: models.Student, cart: models.Cart, cfg: dict):
    if not cart.lines or not cart.restaurant_id:
        return None, False
    group = live_group(db, cart.join_group_id)
    balance = points_balance(db, student.id)
    unlocked = completed_orders(db, student.id) >= cfg["unlockAfterOrders"]
    bill = compute_bill(
        catalog, lines=cart.lines, restaurant_id=cart.restaurant_id, is_student=student.verified, coupon_code=cart.coupon_code,
        split_ways=len(group.participants) + 1 if group else 1, use_points=cart.use_points, points_balance=balance,
        points_unlocked=unlocked, config=cfg,
    )
    return bill, bool(cart.join_group_id and group is None)


def group_out(g: models.Group, me: int) -> dict:
    return {
        "id": g.id, "order_id": g.order_id, "restaurant_id": g.restaurant_id, "host_label": g.host_label, "distance_m": g.distance_m,
        "opened_at": ms(g.opened_at), "expires_at": ms(g.expires_at), "base_fee": g.base_fee, "host_paid": g.host_paid,
        "closed": g.closed,
        "participants": [
            {"label": "You (host)" if (p.is_host and p.student_id == me) else ("You" if p.student_id == me else p.label),
             "host": p.is_host, "me": p.student_id == me, "amount": p.amount, "items": p.items_count}
            for p in g.participants
        ],
    }


def build_state(db: Session, student: models.Student, toast: str | None = None) -> dict:
    catalog = get_catalog(db)
    cfg = rewards_config(db)
    now = now_utc()
    today = today_local()
    ws = local_week_start(now)

    orders = list(db.scalars(select(models.Order).where(models.Order.student_id == student.id).order_by(models.Order.placed_at.desc())))
    spent = sum(o.total for o in orders if o.placed_at >= ws)
    budget = student.weekly_budget or 0
    left = max(0, budget - spent)
    days_left = 7 - today.weekday()
    completed = len(orders)
    is_fasting = fasting_now(student)

    entries = list(db.scalars(select(models.PointsEntry).where(models.PointsEntry.student_id == student.id).order_by(models.PointsEntry.at.desc(), models.PointsEntry.id.desc())))
    cart = get_cart(db, student)
    bill, join_closed = cart_bill(db, catalog, student, cart, cfg)

    mess = db.get(models.MessPlan, student.id)
    mess_out = None
    if mess:
        mess_out = {
            "diet": mess.diet, "tier": mess.tier, "start_date": mess.start_date.isoformat(), "days": mess.days, "skips": mess.skips,
            "lunch_slot": mess.lunch_slot, "dinner_slot": mess.dinner_slot, "renewed": mess.renewed, "block": mess.block,
            "bill": mess_bill(catalog.static["mess_tiers"], mess.tier, mess.start_date, mess.days, mess.skips),
        }

    hosted = list(db.scalars(select(models.Group).where(models.Group.host_student_id == student.id).order_by(models.Group.opened_at.desc())))
    nearby_q = select(models.Group).where(
        (models.Group.host_student_id.is_(None) & (models.Group.audience_student_id == student.id))
        | (models.Group.host_student_id.is_not(None) & (models.Group.host_student_id != student.id))
    ).order_by(models.Group.expires_at)
    nearby = list(db.scalars(nearby_q))
    if not any(g.host_student_id is None and g.expires_at > now for g in nearby):
        refresh_nearby(db, student)  # sample nearby orders are time-boxed; bring fresh ones back
        db.flush()
        nearby = list(db.scalars(nearby_q))
    # Keep orders that closed recently (shown greyed out) or that this student joined.
    nearby = [g for g in nearby if g.expires_at > now - timedelta(minutes=30) or any(p.student_id == student.id for p in g.participants)]

    log = meal_log(catalog, [{"placed_on": o.placed_at.astimezone().date(), "lines": o.lines, "sample": o.sample, "kind_care": o.kind_care} for o in orders], today)
    score = weekly_score(log)
    nut = nudges(catalog, score, diet=student.diet, allergies=student.allergies or [], is_fasting=is_fasting, is_student=student.verified)
    db.commit()

    return {
        "profile": {
            "onboarded": student.onboarded, "email": student.email, "verified": student.verified, "name": student.name,
            "diet": student.diet, "allergies": student.allergies or [], "fasting": student.fasting or [], "block": student.block,
            "weekly_budget": student.weekly_budget, "show_all": student.show_all, "comfort_care": student.comfort_care,
            "exam_mode": student.exam_mode,
        },
        "derived": {
            "spent": spent, "budget": budget, "left": left, "days_left": days_left, "per_day": left // days_left if days_left else left,
            "completed": completed, "unlock_at": cfg["unlockAfterOrders"], "unlocked": completed >= cfg["unlockAfterOrders"],
            "is_student": student.verified, "is_fasting": is_fasting, "fasting_scheduled": is_scheduled_fast(student.fasting or [], today),
        },
        "cart": {
            "restaurant_id": cart.restaurant_id, "lines": cart.lines or [], "coupon_code": cart.coupon_code, "use_points": cart.use_points,
            "discreet": cart.discreet, "join_group_id": cart.join_group_id, "join_group_closed": join_closed,
            "bill": bill.to_dict() if bill else None,
        },
        "orders": [
            {"id": o.id, "restaurant_id": o.restaurant_id, "items": o.lines, "original_total": o.original_total, "item_total": o.item_total,
             "coupon_code": o.coupon_code, "coupon_discount": o.coupon_discount, "delivery_fee": o.delivery_fee, "delivery_paid": o.delivery_paid,
             "points_used": o.points_used, "points_discount": o.points_discount, "total": o.total, "points_earned": o.points_earned,
             "placed_at": ms(o.placed_at), "kind_care": o.kind_care, "discreet": o.discreet, "joined_group_id": o.joined_group_id, "sample": o.sample}
            for o in orders
        ],
        "points": {
            "balance": sum(e.delta for e in entries),
            "history": [{"id": e.id, "label": e.label, "delta": e.delta, "at": ms(e.at), "sample": e.sample} for e in entries],
        },
        "mess": mess_out,
        "groups": [group_out(g, student.id) for g in hosted],
        "nearby": [group_out(g, student.id) for g in nearby],
        "rewards_config": cfg,
        "streak_claimed": student.streak_claimed_week == ws.date(),
        "nutrition": {"score": score, "nudges": nut, "log": log},
        "toast": toast,
    }


def sourced_label(order: models.Order, restaurant: dict) -> str:
    """Points-history label. Discreet Period Pantry orders never name the store or products."""
    return "Order (discreet)" if order.discreet else f"Order at {restaurant['name']}"


def budget_left(db: Session, student: models.Student) -> int:
    ws = local_week_start()
    spent = db.scalar(select(func.coalesce(func.sum(models.Order.total), 0)).where(models.Order.student_id == student.id, models.Order.placed_at >= ws))
    return max(0, (student.weekly_budget or 0) - int(spent))
