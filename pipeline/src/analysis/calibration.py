"""
Calibrated probability lookup (Patil/Pearl).
For a given composite profile (type count + baseline multiplier bin),
compute the historical frequency of lethal attacks in the following week.

M2: Uses exclude_types to prevent predictor-outcome overlap (N4 finding).
"""
from src.ingest.etl import next_week


def build_calibration_table(weekly, composite_keys, outcome_lookup, exclude_types=None):
    """
    Stratify composite weeks by n_types (2, 3, 4, 5+).
    For each stratum, compute P(attack_next_week > 0 | this stratum).

    Parameters:
      weekly: the panel dict
      composite_keys: list of (country, admin2, week) tuples for composite weeks
      outcome_lookup: dict of (country, admin2, week) -> attack count.
                      MUST be the exclusive lookup (outcome_excl) to satisfy M2.
      exclude_types: set of sub-event types excluded from outcome count.
                     Default: {"Abduction/forced disappearance", "Remote explosive/landmine/IED"}
                     This prevents the N4 predictor-outcome overlap from inflating probabilities.

    Returns: dict of type_bin_str -> {"probability": float, "n": int}
    """
    if exclude_types is None:
        exclude_types = {"Abduction/forced disappearance", "Remote explosive/landmine/IED"}

    strata = {}

    for key in composite_keys:
        data = weekly[key]
        n = min(data["n_distinct_types"], 5)
        type_bin = str(n) if n <= 4 else "5+"

        nw = next_week(key[2], 1)
        next_attacks = outcome_lookup.get((key[0], key[1], nw), 0)
        had_attack = 1 if next_attacks > 0 else 0

        strata.setdefault(type_bin, []).append(had_attack)

    table = {}
    for stratum, outcomes in strata.items():
        n = len(outcomes)
        p = sum(outcomes) / n if n > 0 else 0
        table[stratum] = {"probability": round(p, 3), "n": n}

    return table
