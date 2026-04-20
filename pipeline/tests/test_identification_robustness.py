"""Unit tests for compute_identification_robustness."""
from src.analysis.sensitivity import compute_identification_robustness


def _make_weekly():
    """Tiny fixture: 4 districts × 10 weeks with synthetic KAFD/IED/attack counts."""
    weekly = {}
    # District A: KAFD=2, IED=2 in week 0; heavy attacks elsewhere → flagged & high-violence
    # District B: KAFD=2, IED=2 in week 0; low attacks elsewhere → flagged & not high-violence
    # District C: no KAFD/IED co-occurrence; heavy attacks → not flagged, high-violence
    # District D: no KAFD/IED co-occurrence; low attacks → not flagged, not high-violence
    for w in range(10):
        weekly[("X", "A", w)] = {
            "types": {"Abduction/forced disappearance": 2 if w == 0 else 0,
                      "Remote explosive/landmine/IED": 2 if w == 0 else 0,
                      "Attack": 3 if w > 0 else 0},
            "n_distinct_types": 2 if w == 0 else 1,
            "attacks_excl_kafd_ied": 3 if w > 0 else 0,
        }
        weekly[("X", "B", w)] = {
            "types": {"Abduction/forced disappearance": 2 if w == 0 else 0,
                      "Remote explosive/landmine/IED": 2 if w == 0 else 0,
                      "Attack": 0},
            "n_distinct_types": 2 if w == 0 else 0,
            "attacks_excl_kafd_ied": 0,
        }
        weekly[("X", "C", w)] = {
            "types": {"Attack": 4},
            "n_distinct_types": 1,
            "attacks_excl_kafd_ied": 4,
        }
        weekly[("X", "D", w)] = {
            "types": {"Attack": 0},
            "n_distinct_types": 0,
            "attacks_excl_kafd_ied": 0,
        }
    return weekly


def test_ident_robustness_schema():
    weekly = _make_weekly()
    result = compute_identification_robustness(weekly, clean_baseline_rate=0.5, n_values=[1, 2])
    assert "ident_robustness" in result
    assert "ident_pr_curve" in result
    for n in [1, 2]:
        row = result["ident_robustness"][n]
        for key in ("tp", "fp", "tn", "fn", "precision", "recall", "f1",
                    "lift", "flagged", "high_violence", "excluded", "p_value"):
            assert key in row, f"missing {key} in N={n} row"
    assert len(result["ident_pr_curve"]) == 2
    assert [pt["n"] for pt in result["ident_pr_curve"]] == [1, 2]
