"""Tests for empirical probability calibration."""
import pytest
from collections import defaultdict
from src.analysis.calibration import build_calibration_table
from src.ingest.etl import next_week


def _make_weekly_for_cal(entries):
    """entries = [(country, admin2, week, n_types, types_dict, attacks, attacks_excl)]"""
    weekly = {}
    for country, admin2, week, n_types, types, attacks, attacks_excl in entries:
        key = (country, admin2, week)
        weekly[key] = {
            "types": defaultdict(int, types),
            "n_distinct_types": n_types,
            "attacks": attacks,
            "attacks_excl": attacks_excl,
            "geo_key": f"{country}_{admin2}",
        }
    return weekly


def test_calibration_table_basic():
    weekly = _make_weekly_for_cal([
        ("BF", "Bam", "2024-W10", 2, {"Armed clash": 1, "Attack": 1}, 2, 2),
        ("BF", "Bam", "2024-W11", 1, {"Armed clash": 1}, 1, 1),
    ])
    composite_keys = [("BF", "Bam", "2024-W10")]
    outcome_excl = {k: v["attacks_excl"] for k, v in weekly.items()}
    table = build_calibration_table(weekly, composite_keys, outcome_excl)
    assert "2" in table
    assert table["2"]["probability"] == 1.0
    assert table["2"]["n"] == 1


def test_calibration_table_no_attack_next_week():
    weekly = _make_weekly_for_cal([
        ("BF", "Bam", "2024-W10", 2, {"Armed clash": 1, "Attack": 1}, 2, 2),
    ])
    composite_keys = [("BF", "Bam", "2024-W10")]
    outcome_excl = {k: v["attacks_excl"] for k, v in weekly.items()}
    table = build_calibration_table(weekly, composite_keys, outcome_excl)
    assert table["2"]["probability"] == 0.0


def test_calibration_uses_exclude_types():
    """M2: calibration must use exclusive outcome to prevent predictor-outcome overlap."""
    weekly = _make_weekly_for_cal([
        ("BF", "Bam", "2024-W10", 2,
         {"Abduction/forced disappearance": 1, "Remote explosive/landmine/IED": 1}, 1, 0),
        ("BF", "Bam", "2024-W11", 1,
         {"Abduction/forced disappearance": 1}, 1, 0),
    ])
    composite_keys = [("BF", "Bam", "2024-W10")]
    outcome_excl = {k: v["attacks_excl"] for k, v in weekly.items()}
    table = build_calibration_table(weekly, composite_keys, outcome_excl)
    assert table["2"]["probability"] == 0.0


def test_calibration_table_stratification():
    weekly = _make_weekly_for_cal([
        ("BF", "A", "2024-W10", 2, {"Armed clash": 1, "Attack": 1}, 2, 2),
        ("BF", "A", "2024-W11", 1, {"Armed clash": 1}, 1, 1),
        ("BF", "B", "2024-W10", 3, {"Armed clash": 1, "Attack": 1, "IED": 1}, 3, 1),
        ("BF", "B", "2024-W11", 1, {"Attack": 1}, 1, 1),
    ])
    composite_keys = [("BF", "A", "2024-W10"), ("BF", "B", "2024-W10")]
    outcome_excl = {k: v["attacks_excl"] for k, v in weekly.items()}
    table = build_calibration_table(weekly, composite_keys, outcome_excl)
    assert "2" in table
    assert "3" in table
