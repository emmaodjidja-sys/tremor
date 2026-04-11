"""
Poisson PPML panel regression (C4).
Tests whether the 1.2x temporal signal survives controls.
If beta significant (p < 0.05): upgrade temporal signal to CONFIRMED.
If not: system remains a district identification tool.
"""
import numpy as np
import pandas as pd
import statsmodels.api as sm


def build_panel_df(weekly, composite_keys, outcome_lookup, countries):
    """
    Convert the pipeline's weekly dict into a panel DataFrame suitable
    for regression.

    Parameters:
      weekly: dict of (country, admin2, iso_week) -> {types, attacks, ...}
      composite_keys: set of (country, admin2, iso_week) tuples
      outcome_lookup: dict of (country, admin2, iso_week) -> attack count
      countries: list of country names

    Returns: pandas DataFrame with columns:
      geo_key, country, year_quarter, week, attacks, is_composite,
      lagged_non_outcome
    """
    from src.ingest.etl import next_week

    # Non-outcome types = events that are tracked but not in outcome set
    NON_OUTCOME = frozenset([
        "Protests", "Strategic developments",
        "Riots", "Headquarters or base established",
    ])

    rows = []
    for (country, admin2, week), data in weekly.items():
        if country not in countries:
            continue

        geo_key = f"{country}_{admin2}"
        y, wk = int(week[:4]), int(week.split("W")[1])
        quarter = f"{y}-Q{(wk - 1) // 13 + 1}"

        attacks = outcome_lookup.get((country, admin2, next_week(week, 1)), 0)
        is_composite = 1 if (country, admin2, week) in composite_keys else 0

        # Lagged non-outcome: count of non-outcome events in the previous week
        prev_week = next_week(week, -1)
        prev_data = weekly.get((country, admin2, prev_week), {})
        prev_types = prev_data.get("types", {}) if isinstance(prev_data, dict) else {}
        lagged_non_outcome = sum(
            v for k, v in prev_types.items() if k in NON_OUTCOME
        )

        rows.append({
            "geo_key": geo_key,
            "country": country,
            "year_quarter": quarter,
            "week": week,
            "attacks": attacks,
            "is_composite": is_composite,
            "lagged_non_outcome": lagged_non_outcome,
        })

    return pd.DataFrame(rows)


def estimate_panel_regression(panel_df):
    """
    Poisson PPML with fixed effects and cluster-robust SEs.

    Specification:
      attacks_it = exp(alpha_i + gamma_ct + beta * composite_it + delta * L.non_outcome_it)

    - alpha_i: district FE (absorbed via dummies)
    - gamma_ct: country x year-quarter FE (absorbed via dummies)
    - composite_it: binary (2+ types this district-week)
    - L.non_outcome_it: lagged non-outcome events
    - SEs: cluster-robust at admin2 (geo_key)

    Parameters:
      panel_df: DataFrame with columns:
        geo_key, country, year_quarter, attacks, is_composite,
        lagged_non_outcome

    Returns: dict with:
      beta, se, p_value, ci_lo, ci_hi, n, n_clusters,
      delta (lagged_non_outcome coef), pseudo_r2, status
    """
    df = panel_df.copy()

    if len(df) < 100:
        raise ValueError(f"Panel too small for regression: {len(df)} rows")

    # Create country×quarter interaction for FE
    df["country_quarter"] = df["country"] + "_" + df["year_quarter"]

    # Drop singletons: FE groups with only one observation can't be estimated
    for fe_col in ["geo_key", "country_quarter"]:
        counts = df[fe_col].value_counts()
        keep = counts[counts > 1].index
        df = df[df[fe_col].isin(keep)]

    if len(df) < 100:
        raise ValueError(f"Panel too small after dropping singletons: {len(df)} rows")

    # Build design matrix with FE dummies
    # For large panels, use sparse categorical encoding
    y = df["attacks"].values.astype(float)

    # Regressors of interest
    X_vars = df[["is_composite", "lagged_non_outcome"]].values.astype(float)

    # District FE dummies (drop first to avoid collinearity)
    geo_dummies = pd.get_dummies(df["geo_key"], prefix="d", drop_first=True, dtype=float)

    # Country×quarter FE dummies (drop first)
    cq_dummies = pd.get_dummies(df["country_quarter"], prefix="cq", drop_first=True, dtype=float)

    # Combine
    X = np.column_stack([X_vars, geo_dummies.values, cq_dummies.values])

    # Column names for coefficient extraction
    col_names = (
        ["is_composite", "lagged_non_outcome"]
        + list(geo_dummies.columns)
        + list(cq_dummies.columns)
    )

    # Fit Poisson GLM
    try:
        model = sm.GLM(y, X, family=sm.families.Poisson())

        # Cluster-robust SEs at geo_key level
        cluster_ids = df["geo_key"].values
        result = model.fit(
            cov_type="cluster",
            cov_kwds={"groups": cluster_ids},
            maxiter=100,
        )
    except Exception as e:
        return {
            "beta": None,
            "se": None,
            "p_value": None,
            "ci_lo": None,
            "ci_hi": None,
            "n": len(df),
            "n_clusters": df["geo_key"].nunique(),
            "delta": None,
            "pseudo_r2": None,
            "status": f"ESTIMATION_FAILED: {e}",
        }

    # Extract coefficients of interest
    beta = result.params[0]  # is_composite
    se = result.bse[0]
    p_value = result.pvalues[0]
    ci = result.conf_int(alpha=0.05)

    delta = result.params[1]  # lagged_non_outcome

    # Pseudo R² (McFadden)
    null_model = sm.GLM(y, np.ones(len(y)), family=sm.families.Poisson())
    null_result = null_model.fit()
    pseudo_r2 = 1 - (result.llf / null_result.llf)

    # Determine status
    significant = p_value < 0.05
    positive = beta > 0
    status = "CONFIRMED" if (significant and positive) else "PROVISIONAL"

    return {
        "beta": round(float(beta), 6),
        "se": round(float(se), 6),
        "p_value": round(float(p_value), 6),
        "ci_lo": round(float(ci[0, 0]), 6),
        "ci_hi": round(float(ci[0, 1]), 6),
        "n": len(df),
        "n_clusters": df["geo_key"].nunique(),
        "delta": round(float(delta), 6),
        "pseudo_r2": round(float(pseudo_r2), 6),
        "status": status,
        "irr": round(float(np.exp(beta)), 4),  # Incidence rate ratio
    }
