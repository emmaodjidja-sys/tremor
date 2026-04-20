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
    # Placeholder returning the schema; real logic arrives in Task 2.
    ident = {}
    for n in n_values:
        ident[n] = {"tp": 0, "fp": 0, "tn": 0, "fn": 0,
                    "precision": 0.0, "recall": 0.0, "f1": 0.0, "lift": 0.0,
                    "flagged": 0, "high_violence": 0, "excluded": 0,
                    "p_value": 1.0}
    pr_curve = [{"n": n, "precision": 0.0, "recall": 0.0} for n in n_values]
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
