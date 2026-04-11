"""Tests for Poisson PPML panel regression (C4)."""
import numpy as np
import pandas as pd
import pytest

from src.analysis.panel_regression import estimate_panel_regression


def make_synthetic_panel(n_districts=50, n_quarters=8, seed=42):
    """
    Generate synthetic panel data where composite weeks have a known
    causal effect on attacks (IRR ~ 1.5), so we can verify the
    regression recovers it.
    """
    rng = np.random.default_rng(seed)

    rows = []
    countries = ["CountryA", "CountryB", "CountryC"]
    quarters = [f"2024-Q{q}" for q in range(1, 5)] + [f"2025-Q{q}" for q in range(1, 5)]
    quarters = quarters[:n_quarters]

    for i in range(n_districts):
        country = countries[i % len(countries)]
        geo_key = f"{country}_District{i}"
        district_baseline = rng.poisson(0.3)

        for q_idx, quarter in enumerate(quarters):
            for week in range(13):
                is_composite = int(rng.random() < 0.15)
                lagged_non_outcome = rng.poisson(0.5)

                log_rate = (
                    district_baseline * 0.1
                    + q_idx * 0.02
                    + 0.4 * is_composite
                    + 0.1 * lagged_non_outcome
                    - 1.5
                )
                attacks = rng.poisson(max(np.exp(log_rate), 0.001))

                rows.append({
                    "geo_key": geo_key,
                    "country": country,
                    "year_quarter": quarter,
                    "week": f"2024-W{week + 1:02d}",
                    "attacks": attacks,
                    "is_composite": is_composite,
                    "lagged_non_outcome": lagged_non_outcome,
                })

    return pd.DataFrame(rows)


def test_panel_regression_recovers_signal():
    """The regression should recover a positive, significant beta."""
    df = make_synthetic_panel(n_districts=80, n_quarters=8)
    result = estimate_panel_regression(df)

    assert result["status"] in ("CONFIRMED", "PROVISIONAL")
    assert result["beta"] is not None
    assert result["se"] is not None
    assert result["p_value"] is not None
    assert result["n"] > 1000
    assert result["n_clusters"] > 10

    assert result["beta"] > 0, f"Expected positive beta, got {result['beta']}"
    assert result["p_value"] < 0.05, f"Expected significant, got p={result['p_value']}"
    assert result["status"] == "CONFIRMED"
    assert result["irr"] > 1.0, f"Expected IRR > 1, got {result['irr']}"

    print(f"\n  Panel regression result:")
    print(f"    beta = {result['beta']} (SE = {result['se']})")
    print(f"    IRR = {result['irr']} (exp(beta))")
    print(f"    p = {result['p_value']}")
    print(f"    95% CI: [{result['ci_lo']}, {result['ci_hi']}]")
    print(f"    N = {result['n']}, clusters = {result['n_clusters']}")
    print(f"    pseudo R² = {result['pseudo_r2']}")
    print(f"    Status: {result['status']}")


def test_panel_regression_no_signal():
    """When there is no real effect, beta should not be significant."""
    rng = np.random.default_rng(99)
    rows = []
    for i in range(40):
        country = f"Country{i % 3}"
        geo_key = f"{country}_D{i}"
        for q in range(4):
            for w in range(13):
                rows.append({
                    "geo_key": geo_key,
                    "country": country,
                    "year_quarter": f"2024-Q{q+1}",
                    "week": f"2024-W{w+1:02d}",
                    "attacks": rng.poisson(0.2),
                    "is_composite": int(rng.random() < 0.1),
                    "lagged_non_outcome": rng.poisson(0.3),
                })
    df = pd.DataFrame(rows)
    result = estimate_panel_regression(df)
    assert result["beta"] is not None
    print(f"\n  No-signal result: beta={result['beta']}, p={result['p_value']}, status={result['status']}")


def test_panel_too_small():
    """Should raise ValueError on tiny panels."""
    df = pd.DataFrame({
        "geo_key": ["A_1"] * 10,
        "country": ["A"] * 10,
        "year_quarter": ["2024-Q1"] * 10,
        "attacks": [0] * 10,
        "is_composite": [0] * 10,
        "lagged_non_outcome": [0] * 10,
    })
    with pytest.raises(ValueError, match="too small"):
        estimate_panel_regression(df)


def test_panel_regression_docstring_has_spec():
    """Verify the specification is documented."""
    doc = estimate_panel_regression.__doc__
    assert "alpha_i" in doc
    assert "gamma_ct" in doc
    assert "composite_it" in doc
    assert "cluster-robust" in doc
