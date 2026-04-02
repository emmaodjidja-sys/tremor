"""Tests for composite co-occurrence detection and lead-lag analysis."""
import pytest
from collections import defaultdict
from src.analysis.cooccurrence import (
    detect_composite, compute_lead_lag, compute_clean_baseline,
    compute_two_metrics, compute_exclusive_signal,
    compute_sensitivity_threshold, compute_concentration,
)
from src.ingest.etl import next_week
from src.config import OUTCOME_TYPES, LAGS, PRE_SIGNAL_LAGS


def _make_weekly(entries):
    """Helper: build weekly dict from list of (country, admin2, week, types_dict, attacks, attacks_excl)."""
    weekly = {}
    for country, admin2, week, types, attacks, attacks_excl in entries:
        key = (country, admin2, week)
        weekly[key] = {
            "types": defaultdict(int, types),
            "attacks": attacks,
            "attacks_excl": attacks_excl,
            "fatalities": 0,
            "actors": set(),
            "n_distinct_types": len([v for v in types.values() if v >= 1]),
            "is_composite": len([v for v in types.values() if v >= 1]) >= 2,
            "geo_key": f"{country}_{admin2}",
        }
    return weekly


def test_detect_composite_threshold_2():
    weekly = _make_weekly([
        ("BF", "Bam", "2024-W01", {"Armed clash": 1, "Attack": 1}, 2, 2),
        ("BF", "Bam", "2024-W02", {"Armed clash": 1}, 1, 1),
    ])
    composite = detect_composite(weekly, min_types=2)
    assert ("BF", "Bam", "2024-W01") in composite
    assert ("BF", "Bam", "2024-W02") not in composite


def test_detect_composite_threshold_3():
    weekly = _make_weekly([
        ("BF", "Bam", "2024-W01", {"Armed clash": 1, "Attack": 1, "Looting/property destruction": 1}, 2, 2),
        ("BF", "Bam", "2024-W02", {"Armed clash": 1, "Attack": 1}, 2, 2),
    ])
    composite = detect_composite(weekly, min_types=3)
    assert ("BF", "Bam", "2024-W01") in composite
    assert ("BF", "Bam", "2024-W02") not in composite


def test_compute_lead_lag_basic():
    keys = [("BF", f"D{i}", "2024-W10") for i in range(15)]
    outcome = {}
    for c, a, w in keys:
        for lag in range(-4, 6):
            outcome[(c, a, next_week(w, lag))] = 2.0
    result = compute_lead_lag(keys, outcome, LAGS)
    assert result[0]["mean"] == 2.0
    assert result[0]["n"] == 15


def test_compute_clean_baseline():
    weekly = _make_weekly([
        ("BF", "Bam", "2024-W01", {"Armed clash": 1, "Attack": 1}, 2, 2),
        ("BF", "X", "2024-W01", {"Armed clash": 1}, 1, 1),
        ("BF", "Y", "2024-W01", {"Attack": 1}, 1, 1),
    ])
    composite = {("BF", "Bam", "2024-W01")}
    outcome = {k: v["attacks"] for k, v in weekly.items()}
    baseline = compute_clean_baseline(weekly, composite, outcome, n_sample=100, seed=42)
    assert isinstance(baseline, float)
    assert baseline >= 0


def test_compute_two_metrics():
    lead_lag = {
        -4: {"mean": 2.0}, -3: {"mean": 2.0}, -2: {"mean": 2.0}, -1: {"mean": 2.0},
        0: {"mean": 2.4}, 1: {"mean": 2.1},
    }
    baseline = 0.24
    metrics = compute_two_metrics(lead_lag, baseline, PRE_SIGNAL_LAGS)
    assert metrics["district_identification"] == round(2.1 / 0.24, 1)
    assert metrics["temporal_escalation_t0"] == round(2.4 / 2.0, 2)


def test_compute_concentration():
    weekly = _make_weekly([
        ("BF", "Bam", "2024-W01", {"Armed clash": 1, "Attack": 1}, 2, 2),
        ("BF", "Bam", "2024-W02", {"Armed clash": 1, "Attack": 1}, 2, 2),
        ("BF", "X", "2024-W01", {"Armed clash": 1}, 1, 1),
    ])
    composite = {("BF", "Bam", "2024-W01"), ("BF", "Bam", "2024-W02")}
    result = compute_concentration(weekly, composite)
    assert result["districts_total"] == 2
    assert result["districts_with_composite"] == 1
    assert result["total_composite_weeks"] == 2
