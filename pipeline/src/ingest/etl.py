"""ETL pipeline: ACLED CSV -> weekly admin2 panel."""
import csv
import json
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path


def iso_week(dt):
    iso = dt.isocalendar()
    return f"{iso[0]}-W{iso[1]:02d}"


def next_week(week_str, n=1):
    y, wk = int(week_str[:4]), int(week_str.split("W")[1])
    dt = datetime.strptime(f"{y} {wk} 1", "%G %V %u") + timedelta(days=7 * n)
    return iso_week(dt)


def load_acled(filepath):
    """Load ACLED CSV, return list of dicts."""
    with open(filepath, "r", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def build_weekly_panel(raw, countries, outcome_types, tracked_types):
    """
    Build admin2 x week panel from event-level data.
    Returns:
      weekly: dict of (country, admin2, iso_week) -> {types, attacks, attacks_excl_kafd_ied, fatalities}
      outcome_lookup: dict of (country, admin2, iso_week) -> attack count
      outcome_excl_lookup: dict excluding KAFD+IED from outcome
    """
    EXCL_TYPES = {"Abduction/forced disappearance", "Remote explosive/landmine/IED"}

    weekly = defaultdict(lambda: {
        "types": defaultdict(int),
        "attacks": 0,
        "attacks_excl": 0,
        "fatalities": 0,
        "actors": set(),
    })

    skipped = 0
    for r in raw:
        if r["country"] not in countries:
            continue
        try:
            dt = datetime.strptime(r["event_date"], "%Y-%m-%d")
        except (ValueError, KeyError):
            skipped += 1
            continue

        key = (r["country"], r["admin2"], iso_week(dt))
        st = r["sub_event_type"]
        weekly[key]["types"][st] += 1
        weekly[key]["fatalities"] += int(r.get("fatalities", 0))

        if st in outcome_types:
            weekly[key]["attacks"] += 1
            if st not in EXCL_TYPES:
                weekly[key]["attacks_excl"] += 1

    # Build lookup dicts for lead-lag
    outcome_lookup = {k: v["attacks"] for k, v in weekly.items()}
    outcome_excl_lookup = {k: v["attacks_excl"] for k, v in weekly.items()}

    # Compute derived fields
    for key, data in weekly.items():
        data["n_distinct_types"] = sum(
            1 for st in data["types"] if data["types"][st] >= 1
        )
        data["is_composite"] = data["n_distinct_types"] >= 2
        data["geo_key"] = f"{key[0]}_{key[1]}"

    print(f"Panel built: {len(weekly):,} district-weeks, "
          f"{len(set(k[:2] for k in weekly)):,} districts, "
          f"{len(set(k[2] for k in weekly)):,} weeks")
    if skipped:
        print(f"  Skipped {skipped} events (bad dates)")

    return weekly, outcome_lookup, outcome_excl_lookup
