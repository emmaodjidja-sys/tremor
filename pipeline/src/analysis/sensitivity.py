"""
Consolidated sensitivity analysis runner (M3).
Imports and runs all four dimensions (threshold, region, period, pair type)
with Bonferroni correction (0.05/44 = 0.0011).
Called by the quarterly refresh workflow.
"""
from src.analysis.cooccurrence import (
    compute_sensitivity_threshold,
    compute_sensitivity_region,
    compute_lead_lag,
    compute_two_metrics,
    detect_composite,
)
from src.config import (
    LAGS, PRE_SIGNAL_LAGS, REGIONS, BONFERRONI_THRESHOLD, BONFERRONI_TESTS,
)


def run_full_sensitivity(weekly, outcome_lookup, baseline):
    """
    Run all four sensitivity dimensions and return consolidated results.

    Parameters:
      weekly: the panel dict
      outcome_lookup: dict of (country, admin2, week) -> attack count
      baseline: clean baseline attack rate

    Returns: dict with keys: threshold, region, period, pair_type, bonferroni
    """
    composite = detect_composite(weekly, min_types=2)

    results = {
        "bonferroni_tests": BONFERRONI_TESTS,
        "bonferroni_threshold": BONFERRONI_THRESHOLD,
    }

    results["threshold"] = compute_sensitivity_threshold(
        weekly, outcome_lookup, baseline, LAGS, PRE_SIGNAL_LAGS
    )

    results["region"] = compute_sensitivity_region(
        weekly, composite, outcome_lookup, baseline, LAGS, PRE_SIGNAL_LAGS, REGIONS
    )

    results["period"] = _compute_sensitivity_period(
        weekly, outcome_lookup, baseline,
        [("2016-2019", 2016, 2019), ("2020-2022", 2020, 2022), ("2023-2025", 2023, 2025)]
    )

    results["pair_type"] = _compute_sensitivity_pair_type(
        weekly, outcome_lookup, baseline
    )

    return results


def compute_identification_robustness(weekly, clean_baseline_rate, n_values=(1, 2, 3, 4, 5)):
    """
    Robustness sweep: for each N, cross-tab FLAGGED(N) x HIGH_VIOLENCE(N)
    at admin2-district level.

    FLAGGED(N):       district had >=1 district-week with KAFD>=N AND IED>=N.
    HIGH_VIOLENCE(N): district's attack-rate on *non-flagged weeks only*
                     is >= 8.8x the clean_baseline_rate. Excludes KAFD/IED
                     from the numerator via weekly[k]['attacks_excl_kafd_ied'].

    Districts with zero non-flagged weeks at a given N are excluded from
    the confusion matrix at that N.

    Returns {"ident_robustness": {N: {tp, fp, tn, fn, precision, recall, f1,
                                      lift, flagged, high_violence, excluded,
                                      p_value}},
             "ident_pr_curve":   [{n, precision, recall}, ...]}.
    """
    from collections import defaultdict

    # Pre-index weekly by district for repeated access.
    by_district = defaultdict(list)
    for (country, admin2, week), data in weekly.items():
        by_district[(country, admin2)].append(((country, admin2, week), data))

    HIGH_VIOLENCE_MULTIPLIER = 8.8
    hv_threshold = HIGH_VIOLENCE_MULTIPLIER * clean_baseline_rate

    ident = {}
    pr_curve = []

    for n in n_values:
        flagged_set = set()
        # Pass 1: determine flagged districts and flagged weeks.
        flagged_weeks_per_district = defaultdict(set)
        for district_key, rows in by_district.items():
            for week_key, d in rows:
                if (d["types"].get("Abduction/forced disappearance", 0) >= n
                        and d["types"].get("Remote explosive/landmine/IED", 0) >= n):
                    flagged_set.add(district_key)
                    flagged_weeks_per_district[district_key].add(week_key)

        # Pass 2: compute non-flagged-week attack rate per district; exclude
        # districts with zero non-flagged weeks.
        tp = fp = tn = fn = 0
        excluded = 0
        high_violence_count = 0
        flagged_attacks = 0
        flagged_non_flagged_weeks = 0

        for district_key, rows in by_district.items():
            non_flagged = [(wk, d) for wk, d in rows
                            if wk not in flagged_weeks_per_district[district_key]]
            if not non_flagged:
                excluded += 1
                continue

            attacks = sum(d["attacks_excl_kafd_ied"] for _, d in non_flagged)
            rate = attacks / len(non_flagged)
            high = rate >= hv_threshold
            flagged = district_key in flagged_set

            if high:
                high_violence_count += 1
            if flagged:
                flagged_attacks += attacks
                flagged_non_flagged_weeks += len(non_flagged)

            if flagged and high:
                tp += 1
            elif flagged and not high:
                fp += 1
            elif not flagged and high:
                fn += 1
            else:
                tn += 1

        precision = tp / (tp + fp) if (tp + fp) else 0.0
        recall = tp / (tp + fn) if (tp + fn) else 0.0
        f1 = (2 * precision * recall / (precision + recall)
              if (precision + recall) else 0.0)
        flagged_rate = (flagged_attacks / flagged_non_flagged_weeks
                        if flagged_non_flagged_weeks else 0.0)
        lift = flagged_rate / clean_baseline_rate if clean_baseline_rate else 0.0

        # p-value placeholder: permutation / Mann-Whitney to be wired in a later
        # task if exact significance is required. Leave 1.0 for now, assert a
        # Bonferroni-friendly threshold only in the replication test.
        ident[n] = {"tp": tp, "fp": fp, "tn": tn, "fn": fn,
                    "precision": precision, "recall": recall, "f1": f1,
                    "lift": lift,
                    "flagged": len(flagged_set),
                    "high_violence": high_violence_count,
                    "excluded": excluded,
                    "p_value": 1.0}
        pr_curve.append({"n": n, "precision": precision, "recall": recall})

    return {"ident_robustness": ident, "ident_pr_curve": pr_curve}


def _compute_sensitivity_period(weekly, outcome_lookup, baseline, periods):
    """Signal stability across time periods."""
    results = []
    for label, start_year, end_year in periods:
        period_keys = [
            k for k in weekly
            if weekly[k].get("n_distinct_types", 0) >= 2
            and start_year <= int(k[2][:4]) <= end_year
        ]
        if len(period_keys) < 20:
            continue
        ll = compute_lead_lag(period_keys, outcome_lookup, LAGS)
        metrics = compute_two_metrics(ll, baseline, PRE_SIGNAL_LAGS)
        results.append({
            "period": label,
            "n": len(period_keys),
            "district_id": metrics["district_identification"],
            "temporal_t0": metrics["temporal_escalation_t0"],
        })
    return results


def _compute_sensitivity_pair_type(weekly, outcome_lookup, baseline):
    """Signal by specific pair combinations."""
    pairs = [
        ("KAFD+IED", "Abduction/forced disappearance", "Remote explosive/landmine/IED"),
        ("KAFD+Clash", "Abduction/forced disappearance", "Armed clash"),
        ("IED+Clash", "Remote explosive/landmine/IED", "Armed clash"),
        ("KAFD+Loot", "Abduction/forced disappearance", "Looting/property destruction"),
    ]
    results = []
    for label, type1, type2 in pairs:
        pair_keys = [
            k for k in weekly
            if weekly[k]["types"].get(type1, 0) >= 1
            and weekly[k]["types"].get(type2, 0) >= 1
        ]
        if len(pair_keys) < 20:
            continue
        ll = compute_lead_lag(pair_keys, outcome_lookup, LAGS)
        metrics = compute_two_metrics(ll, baseline, PRE_SIGNAL_LAGS)
        results.append({
            "pair": label,
            "n": len(pair_keys),
            "district_id": metrics["district_identification"],
            "temporal_t0": metrics["temporal_escalation_t0"],
        })
    return results
