"""Tests for alert severity classification."""
import pytest
from src.alert.severity import classify_severity


def test_watch_low_composite():
    result = classify_severity(composite_types=2, baseline_multiplier=3.0, is_novel=False)
    assert result == "elevated"


def test_elevated_first_composite():
    result = classify_severity(composite_types=2, baseline_multiplier=2.0, is_novel=False)
    assert result == "elevated"


def test_high_three_types():
    result = classify_severity(composite_types=3, baseline_multiplier=3.0, is_novel=False)
    assert result == "high"


def test_high_multiplier_above_5():
    result = classify_severity(composite_types=2, baseline_multiplier=6.0, is_novel=False)
    assert result == "high"


def test_novelty_modifier_elevates():
    """R4: first composite in trailing 12 months elevates one level."""
    result = classify_severity(composite_types=2, baseline_multiplier=3.0, is_novel=True)
    assert result == "high"


def test_critical_four_types_high_multiplier():
    result = classify_severity(composite_types=4, baseline_multiplier=6.0, is_novel=False)
    assert result == "critical"


def test_critical_caps_novelty():
    """Novelty cannot elevate above critical."""
    result = classify_severity(composite_types=4, baseline_multiplier=6.0, is_novel=True)
    assert result == "critical"
