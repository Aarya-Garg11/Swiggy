"""In-memory read model of the catalog (restaurants, items, coupons).

The catalog is small and read-heavy, so it's loaded from PostgreSQL once and
cached. Services work on these plain dicts, which keeps them pure and easy to test.
"""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models

SEED_FILE = Path(__file__).resolve().parent.parent / "seed_data.json"


def load_seed() -> dict:
    return json.loads(SEED_FILE.read_text(encoding="utf-8"))


@dataclass
class Catalog:
    restaurants: dict[str, dict] = field(default_factory=dict)
    items: dict[str, dict] = field(default_factory=dict)
    coupons: list[dict] = field(default_factory=list)
    static: dict = field(default_factory=dict)  # diets, allergens, fasts, blocks, mess menu/tiers/slots, sample meals

    def restaurant(self, rid: str | None) -> dict | None:
        return self.restaurants.get(rid) if rid else None

    def item(self, iid: str) -> dict | None:
        return self.items.get(iid)

    def dishes(self) -> list[dict]:
        return [i for i in self.items.values() if i["kind"] == "dish"]

    def food_restaurants(self) -> list[dict]:
        return [r for r in self.restaurants.values() if not r["is_store"]]


def restaurant_to_dict(r: models.Restaurant) -> dict:
    return {
        "id": r.id, "name": r.name, "cuisine": r.cuisine, "tagline": r.tagline, "rating": r.rating,
        "eta": r.eta, "distance_km": r.distance_km, "delivery_fee": r.delivery_fee,
        "student_discount": r.student_discount, "late_night": r.late_night, "is_store": r.is_store,
        "hue": r.hue, "emoji": r.emoji,
    }


def item_to_dict(i: models.Item) -> dict:
    return {
        "id": i.id, "restaurant_id": i.restaurant_id, "kind": i.kind, "name": i.name, "price": i.price,
        "diet": i.diet, "jain": i.jain, "vegan": i.vegan, "fasting": i.fasting,
        "allergens": list(i.allergens or []), "protein": i.protein, "kcal": i.kcal, "tags": list(i.tags or []),
        "course": i.course, "description": i.description, "cat": i.cat, "worth": i.worth,
        "contents": i.contents, "emoji": i.emoji,
    }


def coupon_to_dict(c: models.Coupon) -> dict:
    return {
        "code": c.code, "type": c.type, "value": c.value, "max_discount": c.max_discount,
        "min_order": c.min_order, "student_only": c.student_only, "restaurant_id": c.restaurant_id,
        "title": c.title, "note": c.note,
    }


_cache: Catalog | None = None


def get_catalog(db: Session) -> Catalog:
    global _cache
    if _cache is None:
        _cache = Catalog(
            restaurants={r.id: restaurant_to_dict(r) for r in db.scalars(select(models.Restaurant))},
            items={i.id: item_to_dict(i) for i in db.scalars(select(models.Item))},
            coupons=[coupon_to_dict(c) for c in db.scalars(select(models.Coupon).order_by(models.Coupon.position))],
            static={k: v for k, v in load_seed().items() if k not in {"restaurants", "care_store", "dishes", "care_items", "coupons"}},
        )
    return _cache


def invalidate_catalog() -> None:
    global _cache
    _cache = None


def catalog_from_seed() -> Catalog:
    """Build the catalog straight from seed_data.json (no database). Used by unit tests."""
    data = load_seed()
    restaurants = {}
    for r in [*data["restaurants"], data["care_store"]]:
        restaurants[r["id"]] = {
            "id": r["id"], "name": r["name"], "cuisine": r["cuisine"], "tagline": r["tagline"], "rating": r["rating"], "eta": r["eta"],
            "distance_km": r["distanceKm"], "delivery_fee": r["deliveryFee"], "student_discount": r.get("studentDiscount", 0),
            "late_night": r.get("lateNight", False), "is_store": r.get("isStore", False), "hue": r.get("hue", ""), "emoji": r.get("emoji", ""),
        }
    items = {}
    for d in data["dishes"]:
        items[d["id"]] = {**{k: d[k] for k in ("id", "name", "price", "diet", "jain", "vegan", "fasting", "allergens", "protein", "kcal", "tags", "course")},
                          "restaurant_id": d["r"], "kind": "dish", "description": d.get("desc", ""), "cat": None, "worth": None, "contents": None, "emoji": None}
    for c in data["care_items"]:
        items[c["id"]] = {"id": c["id"], "restaurant_id": c["r"], "kind": c["kind"], "name": c["name"], "price": c["price"], "diet": c.get("diet"),
                          "jain": c.get("jain", False), "vegan": c.get("vegan", False), "fasting": False, "allergens": c.get("allergens", []),
                          "protein": None, "kcal": None, "tags": [], "course": None, "description": c.get("desc", ""), "cat": c.get("cat"),
                          "worth": c.get("worth"), "contents": c.get("contents"), "emoji": c.get("emoji")}
    coupons = [{"code": c["code"], "type": c["type"], "value": c.get("value"), "max_discount": c.get("maxDiscount"), "min_order": c["minOrder"],
                "student_only": c.get("studentOnly", False), "restaurant_id": c.get("restaurantId"), "title": c["title"], "note": c["note"]}
               for c in data["coupons"]]
    static = {k: v for k, v in data.items() if k not in {"restaurants", "care_store", "dishes", "care_items", "coupons"}}
    return Catalog(restaurants=restaurants, items=items, coupons=coupons, static=static)
