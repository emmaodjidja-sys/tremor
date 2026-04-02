"""Actor-level tactical analysis."""
import statistics
import math
from collections import defaultdict, Counter
from datetime import datetime

from src.ingest.etl import next_week


def classify_actor(actor1, actor2=""):
    combined = (actor1 + " " + actor2).lower()
    if any(x in combined for x in ["jnim", "gsim", "group for support of islam",
           "katiba macina", "ansarul islam", "aqim", "ansar dine"]):
        return "JNIM"
    if any(x in combined for x in ["islamic state sahel", "issp"]):
        return "ISSP"
    if any(x in combined for x in ["iswap", "islamic state west africa"]):
        return "ISWAP"
    if "boko haram" in combined and "iswap" not in combined:
        return "BH"
    if "ambazonian" in combined:
        return "AMBA"
    if "communal militia" in combined or "ethnic militia" in combined:
        return "COMM"
    return None


def build_actor_weekly(raw, weekly, countries):
    """Tag each district-week with its dominant actor(s)."""
    for r in raw:
        if r["country"] not in countries:
            continue
        try:
            dt = datetime.strptime(r["event_date"], "%Y-%m-%d")
        except (ValueError, KeyError):
            continue
        from src.ingest.etl import iso_week
        key = (r["country"], r["admin2"], iso_week(dt))
        if key in weekly:
            actor = classify_actor(r["actor1"], r.get("actor2", ""))
            if actor:
                weekly[key].setdefault("actors", set()).add(actor)


def compute_tactical_profiles(raw, countries):
    """Tactical mix by actor category."""
    KEY_TYPES = ["Armed clash", "Attack", "Remote explosive/landmine/IED",
                 "Abduction/forced disappearance", "Looting/property destruction",
                 "Suicide bomb"]

    actor_events = defaultdict(list)
    for r in raw:
        if r["country"] not in countries:
            continue
        actor = classify_actor(r["actor1"], r.get("actor2", ""))
        if actor:
            actor_events[actor].append(r)

    profiles = {}
    for actor, events in actor_events.items():
        total = len(events)
        mix = {}
        for st in KEY_TYPES:
            n = sum(1 for r in events if r["sub_event_type"] == st)
            mix[st] = round(n / total * 100, 1)
        fatalities = sum(int(r.get("fatalities", 0)) for r in events)
        profiles[actor] = {
            "events": total,
            "mix": mix,
            "fatalities": fatalities,
            "fatalities_per_event": round(fatalities / total, 1) if total > 0 else 0,
            "countries": dict(Counter(r["country"] for r in events).most_common(6)),
        }

    return profiles


def compute_jnim_ratios(raw, countries):
    """JNIM KAFD:IED ratio by country and by year."""
    jnim = [r for r in raw
            if r["country"] in countries
            and classify_actor(r["actor1"], r.get("actor2", "")) == "JNIM"]

    by_country = defaultdict(lambda: {"kafd": 0, "ied": 0, "total": 0})
    by_country_year = defaultdict(lambda: defaultdict(lambda: {"kafd": 0, "ied": 0, "total": 0}))

    for r in jnim:
        c = r["country"]
        by_country[c]["total"] += 1
        try:
            year = datetime.strptime(r["event_date"], "%Y-%m-%d").year
        except:
            continue
        by_country_year[c][year]["total"] += 1
        if r["sub_event_type"] == "Abduction/forced disappearance":
            by_country[c]["kafd"] += 1
            by_country_year[c][year]["kafd"] += 1
        elif r["sub_event_type"] == "Remote explosive/landmine/IED":
            by_country[c]["ied"] += 1
            by_country_year[c][year]["ied"] += 1

    ratios = {}
    for c, d in by_country.items():
        if d["total"] < 20:
            continue
        ratios[c] = {
            "kafd": d["kafd"], "ied": d["ied"], "total": d["total"],
            "ratio": round(d["kafd"] / d["ied"], 2) if d["ied"] > 0 else None,
            "by_year": {},
        }
        for year in sorted(by_country_year[c].keys()):
            yd = by_country_year[c][year]
            if yd["total"] < 5:
                continue
            ratios[c]["by_year"][year] = {
                "kafd": yd["kafd"], "ied": yd["ied"], "total": yd["total"],
                "ratio": round(yd["kafd"] / yd["ied"], 1) if yd["ied"] > 0 else None,
            }

    return ratios


def compute_signal_by_actor(weekly, composite_keys, outcome_lookup, baseline, lags, pre_signal_lags):
    """Composite signal strength decomposed by dominant actor."""
    actor_composite = defaultdict(list)
    for key in composite_keys:
        data = weekly[key]
        actors = data.get("actors", set())
        if len(actors) == 1:
            actor_composite[list(actors)[0]].append(key)
        elif len(actors) > 1:
            actor_composite["MULTI"].append(key)

    results = {}
    for actor, keys in actor_composite.items():
        if len(keys) < 30:
            continue
        ll_vals = {}
        for lag in lags:
            vals = [outcome_lookup.get((c, a, next_week(w, lag)), 0) for c, a, w in keys]
            ll_vals[lag] = statistics.mean(vals) if vals else 0

        pre = statistics.mean([ll_vals[l] for l in pre_signal_lags])
        t0 = ll_vals[0]
        t1 = ll_vals[1]

        results[actor] = {
            "n_composite": len(keys),
            "pre_signal": round(pre, 2),
            "t0": round(t0, 2),
            "t1": round(t1, 2),
            "incremental_t0": round(t0 / pre, 2) if pre > 0 else None,
            "district_id_t1": round(t1 / baseline, 1) if baseline > 0 else None,
        }

    return results
