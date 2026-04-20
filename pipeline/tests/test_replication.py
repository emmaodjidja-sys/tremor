"""Replication tests: validate headline numbers against proven pipeline output."""
import json
import pytest
from pathlib import Path


@pytest.fixture
def output():
    path = Path(__file__).parent.parent / "data" / "static" / "pipeline_output.json"
    with open(path) as f:
        return json.load(f)


def test_p1_1_thirteen_countries(output):
    assert output["countries"] == 13


def test_p1_3_district_count(output):
    assert 1400 <= output["districts"] <= 1600


def test_p1_4_composite_weeks(output):
    assert 12000 <= output["composite_weeks"] <= 16000


def test_p1_5_district_identification_exclusive(output):
    val = output["headline_exclusive"]["district_identification"]
    assert 8.0 <= val <= 9.5, f"District ID exclusive: {val}"


def test_p1_6_all_alone_rates_below_threshold(output):
    for item in output["exclusive_signal_test"]:
        assert item["alone_ratio"] <= 2.3, (
            f"{item['type']} alone_ratio={item['alone_ratio']} exceeds 2.3"
        )


def test_p1_7_dose_response_monotonic(output):
    thresholds = output["sensitivity_threshold"]
    for i in range(1, len(thresholds)):
        assert thresholds[i]["district_id"] > thresholds[i - 1]["district_id"], (
            f"Not monotonic at threshold {thresholds[i]['threshold']}"
        )


def test_p1_8_regional_replication(output):
    for region in output["sensitivity_region"]:
        if region["region"] in ["Central Sahel", "Lake Chad Basin", "Coastal"]:
            assert region["district_id"] > 1.5, (
                f"{region['region']} district_id={region['district_id']} below 1.5x"
            )


def test_p1_9_clean_baseline_exclusive(output):
    val = output["headline_exclusive"]["baseline"]
    assert 0.20 <= val <= 0.28, f"Baseline exclusive: {val}"


def test_temporal_escalation_exclusive(output):
    val = output["headline_exclusive"]["temporal_escalation_t0"]
    assert 1.0 <= val <= 1.5, f"Temporal escalation exclusive: {val}"


def test_kafd_ied_sample_size(output):
    assert output["kafd_ied_weeks"] >= 250, f"KAFD+IED weeks: {output['kafd_ied_weeks']}"


def test_ident_robustness_present(output):
    assert "ident_robustness" in output
    assert "ident_pr_curve" in output
    # Keys come back as strings because JSON.
    assert set(output["ident_robustness"].keys()) == {"1", "2", "3", "4", "5"}
    assert len(output["ident_pr_curve"]) == 5


def test_ident_robustness_n2_lift_in_range(output):
    """
    N=2 lift is a district-level, non-flagged-weeks quantity — distinct from
    the page's 8.8x headline (which is a week-level t+1 effect). First-pass
    value on real data: ~7.6x. Tolerance ±0.9 accommodates clean-baseline
    sampling drift (seed=42, n_sample=8000). See spec §3.6.
    """
    lift = output["ident_robustness"]["2"]["lift"]
    assert 7.0 <= lift <= 8.5, f"N=2 lift={lift:.3f}, expected ~7.6x in [7.0, 8.5]"


def test_ident_robustness_sanity(output):
    for n in ["1", "2", "3", "4", "5"]:
        row = output["ident_robustness"][n]
        assert 0.0 <= row["precision"] <= 1.0
        assert 0.0 <= row["recall"] <= 1.0
        # F1 algebra
        p, r = row["precision"], row["recall"]
        expected_f1 = 2 * p * r / (p + r) if (p + r) else 0.0
        assert abs(row["f1"] - expected_f1) < 1e-6
        # TP+FP+TN+FN+excluded = total districts (expected near 1,510)
        total = row["tp"] + row["fp"] + row["tn"] + row["fn"] + row["excluded"]
        assert 1400 <= total <= 1600, f"N={n} total={total}"


def test_bonferroni_bumped_to_49():
    from src.config import BONFERRONI_TESTS
    assert BONFERRONI_TESTS == 49
