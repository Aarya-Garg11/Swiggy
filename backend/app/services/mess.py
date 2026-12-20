"""Campus Mess: rotating menu, plan dates and billing."""
from __future__ import annotations

from datetime import date, timedelta

EPOCH_MONDAY = date(2024, 1, 1)


def menu_for(menu: dict, diet: str, day: date) -> dict:
    """11-item pools rotate so no meal repeats within a week."""
    pool = menu.get(diet) or menu["veg"]
    n = (day - EPOCH_MONDAY).days
    return {"lunch": pool["lunch"][n % 11], "dinner": pool["dinner"][(n + 5) % 11]}


def plan_dates(start: date, days: int) -> list[date]:
    return [start + timedelta(days=i) for i in range(days)]


def mess_bill(tiers: list[dict], tier_id: str, start: date, days: int, skips: list[str]) -> dict:
    tier = next(t for t in tiers if t["id"] == tier_id)
    in_plan = {d.isoformat() for d in plan_dates(start, days)}
    skipped = len({s for s in skips if s in in_plan})
    full = tier["perDay"] * days
    return {
        "perDay": tier["perDay"], "full": full, "skipped": skipped, "credit": skipped * tier["perDay"],
        "payable": full - skipped * tier["perDay"], "ordering": tier["orderingCostPerDay"] * (days - skipped),
    }
