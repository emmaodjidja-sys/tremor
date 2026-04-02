"""
Poisson PPML panel regression (C4).
Tests whether the 1.2x temporal signal survives controls.
If beta significant (p < 0.05): upgrade temporal signal to CONFIRMED.
If not: system remains a district identification tool.
"""


def estimate_panel_regression(panel_df):
    """
    Specification:
      attacks_it = exp(alpha_i + gamma_ct + beta * composite_it + delta * L.non_outcome_it)

    - alpha_i: district FE
    - gamma_ct: country x year-quarter FE
    - composite_it: binary (2+ types this district-week)
    - L.non_outcome_it: lagged non-outcome events (protests, strategic devs)
    - SEs: cluster-robust at admin2

    Parameters:
      panel_df: pandas DataFrame with columns:
        - geo_key: district identifier
        - country: country name
        - year_quarter: string like "2024-Q1"
        - attacks: outcome count (exclusive of triggering types)
        - is_composite: binary indicator
        - lagged_non_outcome: lagged non-outcome event count

    Returns: dict with coefficient, se, p_value, n, n_clusters, pseudo_r2
    """
    raise NotImplementedError(
        "Panel regression requires full panel DataFrame. "
        "Run after quarterly refresh builds the complete panel."
    )
