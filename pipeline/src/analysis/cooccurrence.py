"""Detect composite co-occurrence weeks and compute lead-lag signals."""
import math
import statistics
import random
from collections import defaultdict

from src.ingest.etl import next_week


def detect_composite(weekly, min_types=2):
    """Return set of composite district-week keys."""
    composite = set()
    for key, data in weekly.items():
        if data["n_distinct_types"] >= min_types:
            composite.add(key)
    return composite


def compute_lead_lag(keys, outcome_lookup, lags):
    """
    For a set of signal district-week keys, compute mean outcome
    at each lag position. Returns dict lag -> {mean, ci_lo, ci_hi, n}.
    """
    results = {}
    for lag in lags:
        vals = [outcome_lookup.get((c, a, next_week(w, lag)), 0) for c, a, w in keys]
        n = len(vals)
        if n < 10:
            results[lag] = {"mean": 0, "ci_lo": 0, "ci_hi": 0, "n": n}
            continue
        mean = statistics.mean(vals)
        se = statistics.stdev(vals) / math.sqrt(n)
        results[lag] = {
            "mean": round(mean, 4),
            "ci_lo": round(mean - 1.96 * se, 4),
            "ci_hi": round(mean + 1.96 * se, 4),
            "n": n,
        }
    return results


def compute_clean_baseline(weekly, composite_keys, outcome_lookup, n_sample=8000, seed=42):
    """Baseline attack rate from non-composite district-weeks."""
    clean_keys = [k for k in weekly if k not in composite_keys]
    random.seed(seed)
    if len(clean_keys) > n_sample:
        sample = random.sample(clean_keys, n_sample)
    else:
        sample = clean_keys
    vals = [outcome_lookup.get((c, a, next_week(w, 1)), 0) for c, a, w in sample]
    return round(float(statistics.mean(vals)), 4)


def compute_two_metrics(lead_lag, baseline, pre_signal_lags):
    """
    District identification: t+1 / baseline
    Temporal escalation: t=0 / pre-signal corridor
    """
    pre = statistics.mean([lead_lag[lag]["mean"] for lag in pre_signal_lags])
    t0 = lead_lag[0]["mean"]
    t1 = lead_lag[1]["mean"]

    return {
        "district_identification": round(t1 / baseline, 1) if baseline > 0 else None,
        "temporal_escalation_t0": round(t0 / pre, 2) if pre > 0 else None,
        "temporal_escalation_t1": round(t1 / pre, 2) if pre > 0 else None,
        "baseline": baseline,
        "pre_signal_corridor": round(pre, 3),
        "t0_mean": round(t0, 3),
        "t1_mean": round(t1, 3),
    }


def compute_exclusive_signal(weekly, sub_event_type, outcome_lookup, baseline,
                             outcome_types):
    """
    Compare next-week attacks when a type occurs alone vs with concurrent attacks.
    Proves no single type carries a standalone signal.
    """
    has_type = [k for k in weekly
                if weekly[k]["types"].get(sub_event_type, 0) > 0]

    alone = [k for k in has_type
             if not any(weekly[k]["types"].get(st, 0) > 0
                        for st in outcome_types if st != sub_event_type)]
    concurrent = [k for k in has_type if k not in set(alone)]

    alone_vals = [outcome_lookup.get((c, a, next_week(w, 1)), 0) for c, a, w in alone]
    conc_vals = [outcome_lookup.get((c, a, next_week(w, 1)), 0) for c, a, w in concurrent]

    alone_rate = statistics.mean(alone_vals) if alone_vals else 0
    conc_rate = statistics.mean(conc_vals) if conc_vals else 0

    return {
        "type": sub_event_type,
        "alone_rate": round(alone_rate, 3),
        "alone_ratio": round(alone_rate / baseline, 1) if baseline > 0 else None,
        "concurrent_rate": round(conc_rate, 3),
        "concurrent_ratio": round(conc_rate / baseline, 1) if baseline > 0 else None,
        "n_alone": len(alone),
        "n_concurrent": len(concurrent),
    }


def compute_sensitivity_threshold(weekly, outcome_lookup, baseline, lags, pre_signal_lags):
    """Dose-response across thresholds 2-5."""
    results = []
    for thresh in [2, 3, 4, 5]:
        keys = [k for k in weekly if weekly[k]["n_distinct_types"] >= thresh]
        if len(keys) < 20:
            continue
        ll = compute_lead_lag(keys, outcome_lookup, lags)
        metrics = compute_two_metrics(ll, baseline, pre_signal_lags)
        results.append({
            "threshold": thresh,
            "n": len(keys),
            "district_id": metrics["district_identification"],
            "temporal_t0": metrics["temporal_escalation_t0"],
        })
    return results


def compute_sensitivity_region(weekly, composite_keys, outcome_lookup, baseline,
                               lags, pre_signal_lags, regions):
    """Signal by region."""
    region_keys = defaultdict(list)
    for key in composite_keys:
        country = key[0]
        region = regions.get(country, "Unknown")
        region_keys[region].append(key)

    results = []
    for region, keys in sorted(region_keys.items()):
        if len(keys) < 10:
            continue
        ll = compute_lead_lag(keys, outcome_lookup, lags)
        metrics = compute_two_metrics(ll, baseline, pre_signal_lags)
        results.append({
            "region": region,
            "n": len(keys),
            "district_id": metrics["district_identification"],
            "temporal_t0": metrics["temporal_escalation_t0"],
        })
    return results


def compute_concentration(weekly, composite_keys):
    """Spatial concentration analysis (N5)."""
    districts_total = len(set(k[:2] for k in weekly))
    districts_composite = len(set(k[:2] for k in composite_keys))

    comp_per_district = defaultdict(int)
    for k in composite_keys:
        comp_per_district[k[:2]] += 1

    sorted_counts = sorted(comp_per_district.values(), reverse=True)
    total_comp = sum(sorted_counts)
    top50 = sum(sorted_counts[:50]) if len(sorted_counts) >= 50 else total_comp

    return {
        "districts_total": districts_total,
        "districts_with_composite": districts_composite,
        "pct_with_composite": round(districts_composite / districts_total * 100, 1),
        "total_composite_weeks": total_comp,
        "top50_composite_weeks": top50,
        "top50_pct": round(top50 / total_comp * 100, 0) if total_comp > 0 else 0,
    }
