"""Dietary Safe Mode. Uses restaurant-declared data only: it can flag and hide
dishes but never guarantees that a dish is safe."""
from __future__ import annotations

from datetime import date

WEEKDAY_FASTS = {"mon": 0, "thu": 3, "sat": 5}  # Python weekday(): Monday = 0
DIET_LABEL = {"veg": "Vegetarian", "egg": "Eggitarian", "nonveg": "Non-veg", "jain": "Jain", "vegan": "Vegan"}


def is_scheduled_fast(fasting: list[str], today: date) -> bool:
    return any(WEEKDAY_FASTS.get(f) == today.weekday() for f in fasting)


def is_fasting_today(fasting: list[str], override_date: date | None, override_value: bool | None, today: date) -> bool:
    """A manual on/off only counts for the day it was set."""
    if override_date == today and override_value is not None:
        return override_value
    return is_scheduled_fast(fasting, today)


def check_item(item: dict, diet: str, allergies: list[str], is_fasting: bool = False) -> list[str]:
    """Return the reasons an item does NOT suit the profile (empty list = suits)."""
    reasons: list[str] = []
    if item["kind"] == "care":
        return reasons
    item_diet = item.get("diet") or "veg"
    if diet == "veg" and item_diet != "veg":
        reasons.append("Contains egg" if item_diet == "egg" else "Non-veg")
    if diet == "egg" and item_diet == "nonveg":
        reasons.append("Non-veg")
    if diet == "jain":
        if item_diet != "veg":
            reasons.append("Contains egg" if item_diet == "egg" else "Non-veg")
        elif not item.get("jain"):
            reasons.append("Not Jain-friendly (onion/garlic/root veg)")
    if diet == "vegan" and not item.get("vegan"):
        reasons.append("Not vegan" if item_diet != "veg" else "Not vegan (dairy/honey)")
    hits = [a for a in item.get("allergens") or [] if a in allergies]
    if hits:
        reasons.append("Contains " + ", ".join(hits))
    if is_fasting and not item.get("fasting") and item["kind"] != "bundle":
        reasons.append("Not fasting-friendly")
    return reasons


def is_safe(item: dict, diet: str, allergies: list[str], is_fasting: bool = False) -> bool:
    return not check_item(item, diet, allergies, is_fasting)
