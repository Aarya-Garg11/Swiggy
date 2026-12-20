from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .. import schemas
from ..db import get_db
from ..services.catalog import get_catalog
from ..services.mess import menu_for
from ..services.safety import check_item

router = APIRouter(tags=["Catalog"])


def restaurant_out(r: dict) -> dict:
    return r


def item_out(i: dict) -> dict:
    return {**i, "r": i["restaurant_id"], "desc": i["description"]}


@router.get("/catalog", response_model=schemas.CatalogOut, summary="All restaurants, items, coupons and app constants (sample data)")
def catalog(db: Session = Depends(get_db)):
    c = get_catalog(db)
    items = list(c.items.values())
    return {
        "restaurants": c.food_restaurants(), "care_store": c.restaurant("care"),
        "dishes": [item_out(i) for i in items if i["kind"] == "dish"],
        "care_items": [item_out(i) for i in items if i["kind"] != "dish"],
        "coupons": c.coupons, **{k: c.static[k] for k in ("diets", "allergens", "fasts", "blocks", "mess_tiers", "mess_menu", "mess_slots")},
    }


@router.get("/restaurants", response_model=list[schemas.RestaurantOut])
def restaurants(db: Session = Depends(get_db)):
    return get_catalog(db).food_restaurants()


@router.get("/restaurants/{restaurant_id}/items", response_model=list[schemas.ItemOut], summary="Menu, optionally filtered by Safe Mode")
def restaurant_items(
    restaurant_id: str,
    diet: schemas.Diet | None = Query(None, description="Only items that suit this diet"),
    allergies: list[str] = Query([], description="Hide items containing these"),
    fasting: bool = Query(False, description="Only fasting-friendly items"),
    db: Session = Depends(get_db),
):
    c = get_catalog(db)
    if c.restaurant(restaurant_id) is None:
        raise HTTPException(404, "Restaurant not found")
    items = [i for i in c.items.values() if i["restaurant_id"] == restaurant_id]
    if diet or allergies or fasting:
        items = [i for i in items if not check_item(i, diet or "nonveg", allergies, fasting)]
    return [item_out(i) for i in items]


@router.get("/coupons", response_model=list[schemas.CouponOut])
def coupons(db: Session = Depends(get_db)):
    return get_catalog(db).coupons


@router.get("/mess/menu", summary="Rotating mess menu for a week")
def mess_menu(diet: str = "veg", week_of: date | None = None, db: Session = Depends(get_db)):
    from datetime import timedelta
    start = (week_of or date.today())
    start = start - timedelta(days=start.weekday())
    menu = get_catalog(db).static["mess_menu"]
    return [{"date": (start + timedelta(days=i)).isoformat(), **menu_for(menu, diet, start + timedelta(days=i))} for i in range(7)]
