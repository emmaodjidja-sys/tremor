"""Tests for information-theoretic surprise scoring."""
import pytest
from src.analysis.surprise import build_combination_history, compute_surprise
from collections import defaultdict


def _make_weekly_for_surprise(entries):
    """Helper: entries = [(geo_key, types_present_list, count_per_type)]"""
    weekly = {}
    for i, (geo_key, types, count) in enumerate(entries):
        key = ("C", geo_key, f"2024-W{i+1:02d}")
        weekly[key] = {
            "types": defaultdict(int, {t: count for t in types}),
            "geo_key": geo_key,
        }
    return weekly


def test_build_combination_history_counts():
    weekly = _make_weekly_for_surprise([
        ("Bam", ["Armed clash", "Attack"], 1),
        ("Bam", ["Armed clash", "Attack"], 1),
        ("Bam", ["Armed clash", "IED"], 1),
    ])
    history = build_combination_history(weekly)
    assert history["Bam"]["Armed clash|Attack"] == 2
    assert history["Bam"]["Armed clash|IED"] == 1


def test_build_combination_history_skips_single_type():
    weekly = _make_weekly_for_surprise([
        ("Bam", ["Armed clash"], 1),
    ])
    history = build_combination_history(weekly)
    assert len(history["Bam"]) == 0


def test_compute_surprise_known_combo():
    history = {"Bam": {"Armed clash|Attack": 4, "Armed clash|IED": 4}}
    surprise = compute_surprise("Bam", ["Armed clash", "Attack"], history)
    assert surprise == 1.0


def test_compute_surprise_never_seen():
    history = {"Bam": {"Armed clash|Attack": 4}}
    surprise = compute_surprise("Bam", ["IED", "Looting"], history)
    assert surprise == 10.0


def test_compute_surprise_new_district():
    history = {}
    surprise = compute_surprise("NewDistrict", ["Armed clash", "Attack"], history)
    assert surprise == 10.0


def test_compute_surprise_rare_combo():
    history = {"Bam": {"Armed clash|Attack": 1, "Armed clash|IED": 99}}
    surprise = compute_surprise("Bam", ["Armed clash", "Attack"], history)
    assert 6.0 < surprise < 7.0
