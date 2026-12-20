"""AI Meal Recommender.

Text understanding is rule-based (parse_query). All ranking and every price,
coupon and saving comes from compute_bill(): deterministic code over the catalog.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field

from .catalog import Catalog
from .pricing import Bill, compute_bill
from .safety import DIET_LABEL, check_item, is_safe

CUISINES = ["Any", "North Indian", "South Indian", "Jain", "Healthy", "Wraps", "Biryani", "Snacks", "Late night"]
PICK_KINDS = ("value", "healthy", "filling")


def parse_query(text: str) -> dict:
    """Turn "₹150 lunch, high protein, spicy" into filters.

    ── LLM PLUG-IN POINT ───────────────────────────────────────
    In production, replace this function's body with a call to an LLM that
    returns exactly this shape:
        {budget, diet, highProtein, healthy, spicy, quick, cuisine, meal, fasting}
    The model only *understands the request*. It must never compute prices,
    coupons or savings: those always come from compute_bill().
    ─────────────────────────────────────────────────────────────
    """
    t = (text or "").lower()
    out: dict = {}
    # Grams of protein, calories and minutes are not money: read and remove them first,
    # so "100 gram protein" is a protein target, not a ₹100 budget.
    g = r"(?:g|gm|gms|gram|grams)\b"
    prot = re.search(rf"(\d{{1,3}})\s*{g}(?:\s+of)?\s+(?:protein|prot)", t) or re.search(
        rf"protein\s*(?:of|:|-|=)?\s*(?:at\s*least|min(?:imum)?|around|about)?\s*(\d{{1,3}})\s*{g}", t)
    if prot:
        out["proteinTarget"] = int(prot.group(1))
        out["highProtein"] = True
        t = t.replace(prot.group(0), " ")
    t = re.sub(r"\d+\s*(?:k?cal|kcals|calories)\b", " ", t)
    t = re.sub(rf"\d+\s*{g}", " ", t)
    if re.search(r"\d+\s*min", t):
        out["quick"] = True
        t = re.sub(r"\d+\s*min\w*", " ", t)
    money = (
        re.search(r"(?:₹|rs\.?|inr)\s*(\d{2,4})", t)
        or re.search(r"(\d{2,4})\s*(?:₹|rs|rupees|bucks|/-)", t)
        or re.search(r"(?:under|below|within|budget|upto|up to)\s*(\d{2,4})", t)
        or re.search(r"\b(\d{2,4})\b", t)
    )
    if money:
        out["budget"] = int(money.group(1))
    if re.search(r"\bjain\b", t):
        out["diet"] = "jain"
    elif re.search(r"\bvegan\b", t):
        out["diet"] = "vegan"
    elif re.search(r"non[\s-]?veg|chicken|mutton|fish", t):
        out["diet"] = "nonveg"
    elif re.search(r"\beggs?\b|eggitarian|\banda\b", t):
        out["diet"] = "egg"
    elif re.search(r"\bveg(etarian)?\b", t):
        out["diet"] = "veg"
    if re.search(r"protein|gym|muscle", t):
        out["highProtein"] = True
    if re.search(r"healthy|light|diet\b|clean|salad", t):
        out["healthy"] = True
    if re.search(r"spicy|teekha|masaledar", t):
        out["spicy"] = True
    if re.search(r"vrat|upvas|fasting|navratri|ekadashi|\bon a fast\b", t):
        out["fasting"] = True
    if re.search(r"quick|\bfast\b(?!ing)|asap|hurry|jaldi|\d+\s*min", t) and "on a fast" not in t:
        out["quick"] = True
    if re.search(r"breakfast|morning", t):
        out["meal"] = "breakfast"
    elif "lunch" in t:
        out["meal"] = "lunch"
    elif "dinner" in t:
        out["meal"] = "dinner"
    elif re.search(r"late.?night|midnight|snack", t):
        out["meal"] = "snack"
    if re.search(r"south indian|dosa|idli", t):
        out["cuisine"] = "South Indian"
    elif re.search(r"north indian|roti", t) or ("thali" in t and not out.get("fasting")):
        out["cuisine"] = "North Indian"
    elif "biryani" in t:
        out["cuisine"] = "Biryani"
    elif re.search(r"wrap|roll", t):
        out["cuisine"] = "Wraps"
    elif re.search(r"bowl|salad", t):
        out["cuisine"] = "Healthy"
    return out


def health_score(items: list[dict]) -> float:
    """Average dish quality (so adding items isn't automatically healthier) + total protein."""
    protein = sum(d["protein"] * 1.2 for d in items)
    quality = sum(
        (18 if "vegetables" in d["tags"] else 0) + (15 if "healthy" in d["tags"] else 0) + (10 if "balanced" in d["tags"] else 0)
        - (30 if "junk" in d["tags"] else 0) - (15 if "fried" in d["tags"] else 0)
        for d in items
    ) / len(items)
    return protein + quality


@dataclass
class Combo:
    key: str
    restaurant: dict
    items: list[dict]
    bill: Bill
    protein: int
    kcal: int
    health: float
    spicy: bool
    unsafe: bool


@dataclass
class Recommendation:
    cap: int
    asked: int
    picks: list[tuple[str, Combo]] = field(default_factory=list)
    under: list[Combo] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)


def build_combos(catalog: Catalog, filters: dict, diet: str, allergies: list[str], is_fasting: bool, show_all: bool, is_student: bool) -> list[Combo]:
    combos: list[Combo] = []
    for r in catalog.food_restaurants():
        if filters.get("cuisine") not in (None, "Any") and r["cuisine"] != filters["cuisine"]:
            continue
        if filters.get("quick") and r["eta"] > 25:
            continue
        pool = [d for d in catalog.dishes() if d["restaurant_id"] == r["id"] and (show_all or is_safe(d, diet, allergies, is_fasting))]
        if filters.get("fasting"):
            pool = [d for d in pool if d["fasting"]]
        if filters.get("diet") and filters["diet"] != diet:
            pool = [d for d in pool if is_safe(d, filters["diet"], [], False)]
        mains = [d for d in pool if filters.get("meal") == "snack" or d["course"] == "main"]
        extras = [d for d in pool if d["course"] != "main"]
        sets: list[list[dict]] = []
        for i, m in enumerate(mains):
            sets.append([m])
            sets.extend([m, e] for e in extras if e["id"] != m["id"])
            sets.extend([m, m2] for m2 in mains[i + 1:])
            if filters.get("proteinTarget"):  # one main + two sides/drinks
                sets.extend([m, a, b] for j, a in enumerate(extras) for b in extras[j + 1:] if m["id"] not in (a["id"], b["id"]))
        for items in sets:
            bill = compute_bill(catalog, lines=[{"id": d["id"], "qty": 1} for d in items], restaurant_id=r["id"], is_student=is_student)
            combos.append(Combo(
                key="+".join(d["id"] for d in items), restaurant=r, items=items, bill=bill,
                protein=sum(d["protein"] for d in items), kcal=sum(d["kcal"] for d in items), health=health_score(items),
                spicy=any("spicy" in d["tags"] for d in items),
                unsafe=any(not is_safe(d, diet, allergies, is_fasting) for d in items),
            ))
    return combos


def recommend(catalog: Catalog, filters: dict, *, diet: str, allergies: list[str], is_fasting: bool, show_all: bool, is_student: bool, weekly_left: int | None) -> Recommendation:
    notes: list[str] = []
    asked = int(filters.get("budget") or 150)
    cap = asked
    if weekly_left is not None and weekly_left < asked:
        cap = max(0, int(weekly_left))
        notes.append(f"Capped at ₹{cap}, which is what's left of your weekly budget.")
    strict = {"jain": 3, "vegan": 3, "veg": 2, "egg": 1.5, "nonveg": 1}
    if filters.get("diet") and filters["diet"] != diet and not show_all and strict.get(filters["diet"], 0) < strict.get(diet, 0):
        notes.append(f'Safe Mode keeps your {DIET_LABEL.get(diet, diet)} preference on. Turn on "Show all dishes anyway" to see more.')

    all_combos = [c for c in build_combos(catalog, filters, diet, allergies, is_fasting, show_all, is_student) if c.bill.total <= cap]
    pool = all_combos
    target = filters.get("proteinTarget")
    if target:
        hit = [c for c in pool if c.protein >= target]
        best = max((c.protein for c in pool), default=0)
        if hit:
            pool = hit
        elif pool:
            notes.append(f"No single meal under ₹{cap} reaches {target} g protein. The most you can get in one order is about {best} g (estimated), so these are the highest-protein options.")
            if target > 60:
                notes.append(f"For reference, {target} g is more than most people get in a whole day. Spreading it over the day works better. This is general info, not medical advice.")
            pool = [c for c in pool if c.protein >= best * 0.75]
    elif filters.get("highProtein"):
        hp = [c for c in pool if c.protein >= 20]
        if hp:
            pool = hp
        else:
            notes.append("No high-protein (20 g+) combos fit this budget, so these are the best available.")
    if filters.get("healthy"):
        h = [c for c in pool if not any("junk" in d["tags"] for d in c.items)]
        if h:
            pool = h

    def spice(c: Combo) -> float:
        return 1.15 if filters.get("spicy") and c.spicy else 1.0

    scorers = {
        "value": (lambda c: -c.bill.total + c.protein / 100) if target else lambda c: ((c.protein * 2 + c.kcal / 25) / max(1, c.bill.total)) * spice(c),
        "healthy": lambda c: c.health * spice(c),
        "filling": (lambda c: c.protein * 100 + c.kcal / 10) if target else lambda c: (c.kcal + c.protein * 4) * spice(c),
    }
    rec = Recommendation(cap=cap, asked=asked, notes=notes)
    used: set[str] = set()
    used_restaurants: set[str] = set()
    for kind in PICK_KINDS:
        ranked = sorted((c for c in pool if c.key not in used), key=lambda c: (-scorers[kind](c), c.bill.total))
        # Prefer a restaurant not already shown, so the 3 options feel genuinely different.
        best = ranked[0] if (target and kind == "filling" and ranked) else next((c for c in ranked if c.restaurant["id"] not in used_restaurants), ranked[0] if ranked else None)
        if best:
            used.add(best.key)
            used_restaurants.add(best.restaurant["id"])
            rec.picks.append((kind, best))
    rec.under = sorted((c for c in all_combos if len(c.items) == 1), key=lambda c: (c.bill.total, -c.protein))
    if not all_combos:
        notes.append(f'Nothing fits under ₹{cap} after coupons and delivery. Try a slightly higher budget or switch off "Quick".')
    return rec
