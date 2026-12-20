"""Student Nutrition Assistant. All values are rough estimates from
restaurant-declared menu data. General wellness info, not medical advice."""
from __future__ import annotations

from datetime import date

from .catalog import Catalog
from .pricing import unit_price
from .safety import is_safe


def meal_log(catalog: Catalog, orders: list[dict], today: date) -> list[dict]:
    """Sample history (last 6 days) + real orders placed in the last 7 days.
    orders: [{"placed_on": date, "lines": [...], "sample": bool, "kind_care": bool}]"""
    log = [{**m, "sample": True} for m in catalog.static["sample_meals"]]
    for o in orders:
        if o["sample"] or o["kind_care"]:
            continue
        day_ago = (today - o["placed_on"]).days
        if day_ago > 6 or day_ago < 0:
            continue
        items = [catalog.item(l["id"]) for l in o["lines"]]
        items = [i for i in items if i and i["kind"] == "dish"]
        if not items:
            continue
        log.append({
            "dayAgo": day_ago, "name": " + ".join(i["name"] for i in items), "source": "Order",
            "protein": sum(i["protein"] for i in items), "veg": any("vegetables" in i["tags"] for i in items),
            "junk": any("junk" in i["tags"] for i in items), "balanced": any("balanced" in i["tags"] for i in items),
            "sample": False,
        })
    return log


def _pct(part: float, whole: float) -> int:
    return int(part / whole * 100 + 0.5) if whole else 0


def weekly_score(log: list[dict]) -> dict:
    days = range(7)
    avg_protein = int(sum(m["protein"] for m in log) / 7 + 0.5)
    veg_days = sum(1 for d in days if any(m["dayAgo"] == d and m["veg"] for m in log))
    balanced = sum(1 for m in log if m["balanced"])
    junk = sum(1 for m in log if m["junk"])
    total = max(1, len(log))

    protein = min(100, _pct(avg_protein, 50))
    vegetables = _pct(veg_days, 7)
    balance = _pct(balanced, total)
    junk_ratio = _pct(junk, total)
    junk_score = 100 - junk_ratio
    overall = int(protein * 0.3 + vegetables * 0.3 + balance * 0.2 + junk_score * 0.2 + 0.5)

    days_since_veg = next((d for d in days if any(m["dayAgo"] == d and m["veg"] for m in log)), 7)

    def healthy_day(d: int) -> bool:  # vegetables and no junk
        return any(m["dayAgo"] == d and m["veg"] for m in log) and not any(m["dayAgo"] == d and m["junk"] for m in log)

    streak = 0
    d = 0 if healthy_day(0) else 1
    while d < 7 and healthy_day(d):
        streak += 1
        d += 1
    return {
        "overall": overall, "protein": protein, "vegetables": vegetables, "balance": balance,
        "junkRatio": junk_ratio, "junkScore": junk_score, "avgProtein": avg_protein, "vegDays": veg_days,
        "junkMeals": junk, "total": total, "daysSinceVeg": days_since_veg, "streak": streak,
    }


def _cheapest(catalog: Catalog, pred, diet: str, allergies: list[str], is_fasting: bool, is_student: bool) -> dict | None:
    options = [d for d in catalog.dishes() if pred(d) and is_safe(d, diet, allergies, is_fasting)]
    options.sort(key=lambda d: unit_price(d, catalog.restaurant(d["restaurant_id"]), is_student))
    return options[0] if options else None


def nudges(catalog: Catalog, score: dict, *, diet: str, allergies: list[str], is_fasting: bool, is_student: bool) -> list[dict]:
    """Gentle, non-medical nudges, each optionally with a Safe-Mode dish suggestion."""
    out = []
    if score["daysSinceVeg"] >= 3:
        thali = catalog.item("d101")
        pick = thali if thali and is_safe(thali, diet, allergies, is_fasting) else _cheapest(
            catalog, lambda d: "vegetables" in d["tags"] and d["course"] == "main", diet, allergies, is_fasting, is_student)
        out.append({"id": "veg", "icon": "🥦", "text": f"No vegetables in {score['daysSinceVeg']} days.", "dishId": pick and pick["id"]})
    if score["avgProtein"] < 40:
        pick = _cheapest(catalog, lambda d: d["protein"] >= 14 and d["course"] == "main", diet, allergies, is_fasting, is_student)
        out.append({"id": "protein", "icon": "💪", "text": f"About {score['avgProtein']} g protein a day (estimated). A dal or paneer meal can help.", "dishId": pick and pick["id"]})
    if score["junkRatio"] >= 20:
        pick = _cheapest(catalog, lambda d: "healthy" in d["tags"] and d["course"] != "drink", diet, allergies, is_fasting, is_student)
        out.append({"id": "junk", "icon": "🍎", "text": f"{score['junkMeals']} of {score['total']} meals were junk food. Swap one late-night snack?", "dishId": pick and pick["id"]})
    if not out:
        out.append({"id": "ok", "icon": "🌟", "text": "Nicely balanced week. Keep it up!", "dishId": None})
    return out
