"""Tests for panel regression module."""
import pytest
from src.analysis.panel_regression import estimate_panel_regression


def test_panel_regression_raises_not_implemented():
    """P1.14: module exists and has correct signature."""
    with pytest.raises(NotImplementedError):
        estimate_panel_regression(None)


def test_panel_regression_docstring_has_spec():
    """Verify the specification is documented."""
    doc = estimate_panel_regression.__doc__
    assert "alpha_i" in doc
    assert "gamma_ct" in doc
    assert "composite_it" in doc
    assert "cluster-robust" in doc
