"""Tests for ETL pipeline."""
import pytest
from src.ingest.etl import iso_week, next_week, build_weekly_panel
from src.config import COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES
from datetime import datetime


def test_iso_week_basic():
    dt = datetime(2026, 1, 5)  # Monday of week 2
    result = iso_week(dt)
    assert result == "2026-W02"


def test_iso_week_year_boundary():
    dt = datetime(2025, 12, 29)  # Monday of ISO week 1 of 2026
    result = iso_week(dt)
    assert result == "2026-W01"


def test_next_week_forward():
    assert next_week("2026-W01", 1) == "2026-W02"
    assert next_week("2026-W01", 4) == "2026-W05"


def test_next_week_year_boundary():
    result = next_week("2025-W52", 1)
    assert result == "2026-W01"


def test_next_week_backward():
    result = next_week("2026-W05", -1)
    assert result == "2026-W04"


def test_build_weekly_panel_basic():
    raw = [
        {"country": "Burkina Faso", "admin2": "Bam", "event_date": "2024-01-01",
         "sub_event_type": "Armed clash", "fatalities": "2"},
        {"country": "Burkina Faso", "admin2": "Bam", "event_date": "2024-01-02",
         "sub_event_type": "Attack", "fatalities": "1"},
        {"country": "France", "admin2": "Paris", "event_date": "2024-01-01",
         "sub_event_type": "Attack", "fatalities": "0"},
    ]
    weekly, outcome_incl, outcome_excl = build_weekly_panel(
        raw, COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES
    )
    bam_key = ("Burkina Faso", "Bam", "2024-W01")
    assert bam_key in weekly
    assert weekly[bam_key]["attacks"] == 2
    assert weekly[bam_key]["n_distinct_types"] == 2
    assert weekly[bam_key]["is_composite"] is True
    # France should be excluded
    assert not any(k[0] == "France" for k in weekly)


def test_build_weekly_panel_exclusive_outcome():
    raw = [
        {"country": "Mali", "admin2": "Mopti", "event_date": "2024-03-04",
         "sub_event_type": "Abduction/forced disappearance", "fatalities": "0"},
        {"country": "Mali", "admin2": "Mopti", "event_date": "2024-03-04",
         "sub_event_type": "Remote explosive/landmine/IED", "fatalities": "3"},
        {"country": "Mali", "admin2": "Mopti", "event_date": "2024-03-05",
         "sub_event_type": "Armed clash", "fatalities": "1"},
    ]
    weekly, outcome_incl, outcome_excl = build_weekly_panel(
        raw, COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES
    )
    key = ("Mali", "Mopti", "2024-W10")
    # Inclusive: KAFD is not in OUTCOME_TYPES, IED + clash = 2
    assert outcome_incl[key] == 2
    # Exclusive: removes IED from outcome, only clash = 1
    assert outcome_excl[key] == 1


def test_build_weekly_panel_bad_date_skipped():
    raw = [
        {"country": "Niger", "admin2": "Agadez", "event_date": "not-a-date",
         "sub_event_type": "Attack", "fatalities": "0"},
    ]
    weekly, _, _ = build_weekly_panel(raw, COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES)
    assert len(weekly) == 0
