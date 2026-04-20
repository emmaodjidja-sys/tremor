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


def test_ident_robustness_tp_fp_at_n1():
    """
    District A: flagged (N=1), high-violence (attack_rate ~3.0/wk on non-flagged weeks,
                clean_baseline_rate=0.5 -> ratio 6.0; NOT high-violence at 8.8x).
    District B: flagged, not high-violence.
    District C: not flagged, not high-violence (attack_rate 4.0 on all 10 weeks
                -> ratio 8.0; NOT >=8.8 so still not high-violence).
    District D: not flagged, not high-violence.

    Expected at N=1: flagged=2 (A, B), high_violence=0.
    tp=0, fp=2 (A, B), tn=2 (C, D), fn=0, precision=0.0, recall undefined->0.0.
    """
    weekly = _make_weekly()
    result = compute_identification_robustness(weekly, clean_baseline_rate=0.5, n_values=[1])
    row = result["ident_robustness"][1]
    assert row["flagged"] == 2
    assert row["high_violence"] == 0
    assert row["tp"] == 0
    assert row["fp"] == 2
    assert row["tn"] == 2
    assert row["fn"] == 0
    assert row["precision"] == 0.0


def test_ident_robustness_lift_against_baseline():
    """
    Attack rate in flagged districts (A+B) on their non-flagged weeks:
      A: 3 attacks * 9 weeks = 27 attacks / 9 weeks = 3.0
      B: 0 attacks * 9 weeks = 0 / 9 = 0
      combined: 27 attacks / 18 non-flagged weeks = 1.5 per week
    lift = 1.5 / 0.5 = 3.0.
    """
    weekly = _make_weekly()
    result = compute_identification_robustness(weekly, clean_baseline_rate=0.5, n_values=[1])
    row = result["ident_robustness"][1]
    assert abs(row["lift"] - 3.0) < 1e-6, f"lift={row['lift']}"


def test_ident_robustness_excluded_counted():
    """A district whose every week is a flagged week must be excluded."""
    weekly = {
        ("X", "Z", 0): {
            "types": {"Abduction/forced disappearance": 2,
                      "Remote explosive/landmine/IED": 2,
                      "Attack": 5},
            "n_distinct_types": 2,
            "attacks_excl_kafd_ied": 5,
        }
    }
    result = compute_identification_robustness(weekly, clean_baseline_rate=0.5, n_values=[1])
    row = result["ident_robustness"][1]
    assert row["excluded"] == 1
    assert row["tp"] + row["fp"] + row["tn"] + row["fn"] == 0
