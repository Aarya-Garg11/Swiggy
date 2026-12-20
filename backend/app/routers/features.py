"""AI Picks, Mess, Order Together and Rewards endpoints."""
import secrets
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas
from ..db import get_db
from ..deps import current_student
from ..seed import now_utc, refresh_nearby
from ..services.catalog import get_catalog
from ..services.mess import plan_dates
from ..services.pricing import split_fee, unit_price
from ..services.recommender import parse_query, recommend
from ..services.state import budget_left, build_state, fasting_now, get_cart, local_week_start, rewards_config, today_local

ai = APIRouter(tags=["AI Picks"])
mess = APIRouter(prefix="/mess", tags=["Mess"])
together = APIRouter(prefix="/together", tags=["Order Together"])
rewards = APIRouter(prefix="/rewards", tags=["Rewards"])

DIET_SHORT = {"veg": "Veg", "nonveg": "Non-veg", "jain": "Jain", "vegan": "Vegan"}


# ── AI Picks ───────────────────────────────────────────────────
def combo_out(c) -> dict:
    return {"key": c.key, "restaurant_id": c.restaurant["id"], "item_ids": [d["id"] for d in c.items], "bill": c.bill.to_dict(),
            "protein": c.protein, "kcal": c.kcal, "unsafe": c.unsafe}


@ai.post("/recommend", response_model=schemas.RecommendOut, summary="3 coupon-applied meal options within budget")
def recommend_meals(body: schemas.RecommendRequest, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    """`text` is parsed with simple rules (an LLM would plug in at `parse_query`), then merged over `filters`.
    Ranking, prices and coupons are deterministic and respect Safe Mode and the weekly budget."""
    catalog = get_catalog(db)
    filters = body.filters.model_dump(by_alias=True)
    parsed = parse_query(body.text) if body.text else {}
    filters.update(parsed)
    if not filters.get("budget"):
        filters["budget"] = 150
    is_fasting = fasting_now(me)
    left = budget_left(db, me)
    rec = recommend(catalog, filters, diet=me.diet, allergies=me.allergies or [], is_fasting=is_fasting, show_all=me.show_all,
                    is_student=me.verified, weekly_left=left)
    understood = ", ".join(x for x in [
        f"₹{filters['budget']}", filters.get("meal"), DIET_SHORT.get(filters.get("diet") or ""),
        "vrat-friendly" if filters.get("fasting") or is_fasting else None, "high protein" if filters.get("highProtein") else None,
        "healthy" if filters.get("healthy") else None, "spicy" if filters.get("spicy") else None, "quick" if filters.get("quick") else None,
        filters.get("cuisine") if filters.get("cuisine") not in (None, "Any") else None,
    ] if x)
    reply = (f"Got it: {understood}. Here are {len(rec.picks)} options under ₹{rec.cap} after coupons and delivery."
             if rec.picks else f"Got it: {understood}. {rec.notes[-1] if rec.notes else 'Nothing fits yet.'}")
    return {"filters": schemas.RecommendFilters.model_validate(filters), "understood": understood, "reply": reply, "cap": rec.cap,
            "picks": [{"kind": k, "combo": combo_out(c)} for k, c in rec.picks], "under": [combo_out(c) for c in rec.under], "notes": rec.notes}


# ── Mess ───────────────────────────────────────────────────────
def _plan(db: Session, me: models.Student) -> models.MessPlan:
    plan = db.get(models.MessPlan, me.id)
    if plan is None:
        raise HTTPException(404, "No mess plan yet")
    return plan


@mess.post("", response_model=schemas.AppState, status_code=201, summary="Subscribe for 30 days, starting today")
def subscribe(body: schemas.MessSubscribe, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    if db.get(models.MessPlan, me.id):
        raise HTTPException(409, "You already have a mess plan")
    today = today_local()
    in_plan = {d for d in plan_dates(today, 30)}
    skips = sorted({d.isoformat() for d in body.skips if d in in_plan and d > today})
    db.add(models.MessPlan(student_id=me.id, diet=body.diet, tier=body.tier, start_date=today, days=30, lunch_slot=body.lunch_slot,
                           dinner_slot=body.dinner_slot, block=me.block, skips=skips))
    db.commit()
    return build_state(db, me, toast="Mess plan active · your first meal arrives today")


@mess.patch("", response_model=schemas.AppState, summary="Change delivery slots")
def update_mess(body: schemas.MessPatch, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    plan = _plan(db, me)
    for field, value in body.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(plan, field, value)
    db.commit()
    return build_state(db, me)


@mess.post("/skips/{day}", response_model=schemas.AppState, summary="Skip a day, or un-skip it (future days only)")
def toggle_skip(day: date, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    plan = _plan(db, me)
    if day not in plan_dates(plan.start_date, plan.days):
        raise HTTPException(400, "That day isn't in your plan")
    if day <= today_local():
        raise HTTPException(400, "Today and past days are locked (kitchen cut-off)")
    iso = day.isoformat()
    plan.skips = [s for s in plan.skips if s != iso] if iso in plan.skips else sorted([*plan.skips, iso])
    db.commit()
    return build_state(db, me)


@mess.post("/pause", response_model=schemas.AppState, summary="Skip the next N meal days (e.g. a home visit)")
def pause(days: int = 3, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    plan = _plan(db, me)
    today = today_local()
    nxt = [d.isoformat() for d in plan_dates(plan.start_date, plan.days) if d > today and d.isoformat() not in plan.skips][: max(1, min(days, 14))]
    plan.skips = sorted([*plan.skips, *nxt])
    db.commit()
    return build_state(db, me)


@mess.post("/renew", response_model=schemas.AppState, summary="Renew for next month (+bonus points)")
def renew(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    plan = _plan(db, me)
    bonus = rewards_config(db)["messRenewalBonus"]
    plan.renewed += 1
    db.add(models.PointsEntry(student_id=me.id, label="Mess renewal bonus", delta=bonus, at=now_utc()))
    db.commit()
    return build_state(db, me, toast=f"Mess renewed for next month · +{bonus} bonus points")


@mess.delete("", response_model=schemas.AppState, summary="Cancel the mess plan")
def cancel(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    db.delete(_plan(db, me))
    db.commit()
    return build_state(db, me)


# ── Order Together ─────────────────────────────────────────────
def _open_group(db: Session, group_id: str) -> models.Group:
    g = db.get(models.Group, group_id)
    if g is None:
        raise HTTPException(404, "Shared order not found")
    if g.closed or g.expires_at <= now_utc():
        raise HTTPException(409, "This shared order has closed")
    return g


@together.post("/orders/{order_id}/open", response_model=schemas.AppState, summary="Open your order to students within 500 m for 10 minutes")
def open_group(order_id: str, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    order = db.get(models.Order, order_id)
    if order is None or order.student_id != me.id:
        raise HTTPException(404, "Order not found")
    if order.kind_care:
        raise HTTPException(400, "Order Together isn't available for Period Pantry orders, to keep them private")
    if order.joined_group_id:
        raise HTTPException(400, "This order already joined someone else's delivery")
    if db.query(models.Group).filter_by(order_id=order.id).first():
        raise HTTPException(409, "Already opened for nearby orders")
    restaurant = get_catalog(db).restaurant(order.restaurant_id)
    now = now_utc()
    g = models.Group(id="g" + secrets.token_hex(4), restaurant_id=order.restaurant_id, host_student_id=me.id, order_id=order.id,
                     host_label=f"A student from {me.block}", distance_m=260, base_fee=restaurant["delivery_fee"], host_paid=order.delivery_paid,
                     opened_at=now, expires_at=now + timedelta(minutes=10))
    g.participants.append(models.Participant(student_id=me.id, label=f"A student from {me.block}", is_host=True))
    db.add(g)
    db.commit()
    return build_state(db, me)


@together.post("/groups/{group_id}/close", response_model=schemas.AppState, summary="Stop sharing your order")
def close_group(group_id: str, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    g = db.get(models.Group, group_id)
    if g is None or g.host_student_id != me.id:
        raise HTTPException(404, "Shared order not found")
    g.closed = True
    db.commit()
    return build_state(db, me)


@together.post("/groups/{group_id}/simulate-join", response_model=schemas.AppState, summary="Demo: another student joins the order you host")
def simulate_join(group_id: str, body: schemas.SimulateJoin, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    g = _open_group(db, group_id)
    if g.host_student_id != me.id:
        raise HTTPException(403, "You can only simulate joins on orders you host")
    catalog = get_catalog(db)
    restaurant = catalog.restaurant(g.restaurant_id)
    items_total = 0
    for line in body.lines:
        item = catalog.item(line.id)
        if item is None or item["restaurant_id"] != g.restaurant_id:
            raise HTTPException(400, f"Item {line.id} isn't sold by this restaurant")
        items_total += unit_price(item, restaurant, True) * line.qty
    n = len(g.participants) + 1
    share = split_fee(g.base_fee, n)
    g.participants.append(models.Participant(label=f"A student from {body.block}", amount=(items_total or 105) + share,
                                             items_count=sum(l.qty for l in body.lines) or 1))
    bonus = rewards_config(db)["orderTogetherHostBonus"]
    db.add(models.PointsEntry(student_id=me.id, label=f"Host bonus · a student joined your {restaurant['name']} order", delta=bonus, at=now_utc()))
    db.commit()
    return build_state(db, me, toast=f"A student from {body.block} joined · your delivery share is now ₹{share} · +{bonus} pts")


@together.post("/nearby/{group_id}/join", response_model=schemas.AppState, summary="Join a nearby shared order: starts a cart for it")
def join_nearby(group_id: str, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    g = _open_group(db, group_id)
    if g.host_student_id == me.id:
        raise HTTPException(400, "That's your own order")
    if g.distance_m > 500:
        raise HTTPException(400, "Only orders within 500 m can be joined")
    if any(p.student_id == me.id for p in g.participants):
        raise HTTPException(409, "You already joined this order")
    cart = get_cart(db, me)
    keep = cart.lines if cart.restaurant_id == g.restaurant_id else []
    cart.restaurant_id, cart.lines, cart.join_group_id, cart.coupon_code, cart.use_points = g.restaurant_id, keep, g.id, "auto", False
    db.commit()
    return build_state(db, me)


@together.post("/nearby/refresh", response_model=schemas.AppState, summary="Demo: load fresh nearby shared orders")
def refresh(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    refresh_nearby(db, me)
    db.commit()
    return build_state(db, me)


# ── Rewards ────────────────────────────────────────────────────
@rewards.post("/claim-streak", response_model=schemas.AppState, summary="Claim the healthy-streak bonus (once a week)")
def claim_streak(me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    state = build_state(db, me)
    cfg = state["rewards_config"]
    if state["streak_claimed"]:
        raise HTTPException(409, "Already claimed this week")
    if state["nutrition"]["score"]["streak"] < cfg["healthyStreakDays"]:
        raise HTTPException(400, f"Reach a {cfg['healthyStreakDays']}-day healthy streak first")
    me.streak_claimed_week = local_week_start().date()
    db.add(models.PointsEntry(student_id=me.id, label="Healthy-meal streak bonus", delta=cfg["healthyStreakBonus"], at=now_utc()))
    db.commit()
    return build_state(db, me)


@rewards.patch("/config", response_model=schemas.AppState, summary="Demo admin: change bonus values")
def update_config(body: schemas.RewardsConfigPatch, me: models.Student = Depends(current_student), db: Session = Depends(get_db)):
    row = db.get(models.AppSetting, "rewards")
    row.value = {**row.value, **body.model_dump(by_alias=True, exclude_none=True)}
    db.commit()
    return build_state(db, me)
