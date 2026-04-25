"""TREMOR L1 Pipeline: End-to-end execution on ACLED data."""
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from src.config import (
    COUNTRIES, REGIONS, OUTCOME_TYPES, TRACKED_TYPES,
    COMPOSITE_MIN_TYPES, CLEAN_BASELINE_SAMPLE, CLEAN_BASELINE_SEED,
    LAGS, PRE_SIGNAL_LAGS, BONFERRONI_THRESHOLD, RAW,
)
from src.ingest.etl import load_acled, build_weekly_panel
from src.analysis.cooccurrence import (
    detect_composite, compute_lead_lag, compute_clean_baseline,
    compute_two_metrics, compute_exclusive_signal,
    compute_sensitivity_threshold, compute_sensitivity_region,
    compute_concentration,
)
from src.analysis.sensitivity import compute_identification_robustness
from src.analysis.actor_profiles import (
    build_actor_weekly, compute_tactical_profiles,
    compute_jnim_ratios, compute_signal_by_actor,
)
from src.analysis.panel_regression import (
    build_panel_df, estimate_panel_regression,
)


def run(acled_path):
    t0 = time.time()
    print("=" * 70)
    print("TREMOR L1 PIPELINE — FULL EXECUTION")
    print("=" * 70)

    # ── STEP 1: LOAD DATA ──────────────────────────────────────
    print("\n[1/8] Loading ACLED data...")
    raw = load_acled(acled_path)
    filtered = [r for r in raw if r["country"] in COUNTRIES]
    print(f"  Total events: {len(raw):,}")
    print(f"  Events in 13 target countries: {len(filtered):,}")

    # ── STEP 2: BUILD WEEKLY PANEL ─────────────────────────────
    print("\n[2/8] Building weekly panel...")
    weekly, outcome_incl, outcome_excl = build_weekly_panel(
        raw, COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES
    )

    # ── STEP 3: DETECT COMPOSITE WEEKS ─────────────────────────
    print("\n[3/8] Detecting composite co-occurrence weeks...")
    composite = detect_composite(weekly, COMPOSITE_MIN_TYPES)
    concentration = compute_concentration(weekly, composite)
    print(f"  Composite weeks (>={COMPOSITE_MIN_TYPES} types): {len(composite):,}")
    print(f"  Districts with composite: {concentration['districts_with_composite']}")
    print(f"  Top 50 districts: {concentration['top50_pct']:.0f}% of composite weeks")

    # ── STEP 4: LEAD-LAG ANALYSIS ──────────────────────────────
    print("\n[4/8] Computing lead-lag (KAFD+IED, exclusive)...")
    ki_keys = [k for k in weekly
               if weekly[k]["types"].get("Abduction/forced disappearance", 0) >= 1
               and weekly[k]["types"].get("Remote explosive/landmine/IED", 0) >= 1]
    print(f"  KAFD+IED co-occurrence weeks: {len(ki_keys)}")

    # Exclusive outcome
    ll_excl = compute_lead_lag(ki_keys, outcome_excl, LAGS)
    baseline_excl = compute_clean_baseline(weekly, composite, outcome_excl,
                                           CLEAN_BASELINE_SAMPLE, CLEAN_BASELINE_SEED)
    metrics_excl = compute_two_metrics(ll_excl, baseline_excl, PRE_SIGNAL_LAGS)

    # Inclusive outcome
    ll_incl = compute_lead_lag(ki_keys, outcome_incl, LAGS)
    baseline_incl = compute_clean_baseline(weekly, composite, outcome_incl,
                                           CLEAN_BASELINE_SAMPLE, CLEAN_BASELINE_SEED)
    metrics_incl = compute_two_metrics(ll_incl, baseline_incl, PRE_SIGNAL_LAGS)

    print(f"\n  ┌─────────────────────────────────────────────────────┐")
    print(f"  │ HEADLINE NUMBERS                                    │")
    print(f"  ├─────────────────────────────────────────────────────┤")
    print(f"  │ District identification (excl):  {metrics_excl['district_identification']}x             │")
    print(f"  │ District identification (incl):  {metrics_incl['district_identification']}x             │")
    print(f"  │ Temporal escalation t=0 (excl):  {metrics_excl['temporal_escalation_t0']}x            │")
    print(f"  │ Temporal escalation t=0 (incl):  {metrics_incl['temporal_escalation_t0']}x            │")
    print(f"  │ Clean baseline (excl):           {metrics_excl['baseline']}           │")
    print(f"  │ Clean baseline (incl):           {metrics_incl['baseline']}           │")
    print(f"  │ Pre-signal corridor (excl):      {metrics_excl['pre_signal_corridor']}           │")
    print(f"  │ Pre-signal corridor (incl):      {metrics_incl['pre_signal_corridor']}           │")
    print(f"  └─────────────────────────────────────────────────────┘")

    # ── STEP 4a: IDENTIFICATION ROBUSTNESS SWEEP ───────────────
    print("\n[4a/8] Computing identification robustness sweep...")
    ident_result = compute_identification_robustness(
        weekly, clean_baseline_rate=baseline_excl, n_values=[1, 2, 3, 4, 5]
    )
    print(f"  Ident sweep N=2: lift={ident_result['ident_robustness'][2]['lift']:.2f}x, "
          f"flagged={ident_result['ident_robustness'][2]['flagged']} districts")

    # ── STEP 4b: PANEL REGRESSION (C4) ──────────────────────────
    print("\n[4b/8] Running Poisson PPML panel regression (C4)...")
    panel_df = build_panel_df(weekly, composite, outcome_incl, COUNTRIES)
    panel_result = estimate_panel_regression(panel_df)
    print(f"  beta (is_composite) = {panel_result['beta']}")
    print(f"  SE (cluster-robust) = {panel_result['se']}")
    print(f"  p-value             = {panel_result['p_value']}")
    print(f"  IRR (exp(beta))     = {panel_result['irr']}")
    print(f"  95% CI              = [{panel_result['ci_lo']}, {panel_result['ci_hi']}]")
    print(f"  N = {panel_result['n']}, clusters = {panel_result['n_clusters']}")
    print(f"  pseudo R²           = {panel_result['pseudo_r2']}")
    print(f"  ┌─────────────────────────────────────────────────────┐")
    print(f"  │ TEMPORAL SIGNAL STATUS: {panel_result['status']:<28}│")
    print(f"  └─────────────────────────────────────────────────────┘")

    # ── STEP 5: EXCLUSIVE SIGNAL TEST ──────────────────────────
    print("\n[5/8] Running exclusive signal test...")
    excl_test_types = [
        "Abduction/forced disappearance", "Remote explosive/landmine/IED",
        "Armed clash", "Attack", "Looting/property destruction", "Suicide bomb",
    ]
    excl_results = []
    for st in excl_test_types:
        r = compute_exclusive_signal(weekly, st, outcome_incl, baseline_incl, OUTCOME_TYPES)
        excl_results.append(r)
        print(f"  {st[:30]:<32} alone: {r['alone_ratio']}x  concurrent: {r['concurrent_ratio']}x  (N={r['n_alone']})")
    all_alone_below = all(r["alone_ratio"] <= 1.3 for r in excl_results)
    print(f"  All alone <= 1.3x baseline: {'PASS' if all_alone_below else 'FAIL'}")

    # ── STEP 6: SENSITIVITY ────────────────────────────────────
    print("\n[6/8] Running sensitivity analysis...")
    thresh_sens = compute_sensitivity_threshold(weekly, outcome_incl, baseline_incl, LAGS, PRE_SIGNAL_LAGS)
    print(f"  Threshold dose-response:")
    monotonic = True
    for i, t in enumerate(thresh_sens):
        marker = ""
        if i > 0 and t["district_id"] <= thresh_sens[i - 1]["district_id"]:
            monotonic = False
            marker = " ← NOT MONOTONIC"
        print(f"    >={t['threshold']} types: {t['district_id']}x district ID, {t['temporal_t0']}x temporal (N={t['n']}){marker}")
    print(f"  Monotonic: {'PASS' if monotonic else 'FAIL'}")

    region_sens = compute_sensitivity_region(weekly, composite, outcome_incl, baseline_incl,
                                             LAGS, PRE_SIGNAL_LAGS, REGIONS)
    print(f"  Regional replication:")
    for r in region_sens:
        print(f"    {r['region']:<20} {r['district_id']}x district ID, {r['temporal_t0']}x temporal (N={r['n']})")

    # ── STEP 7: ACTOR ANALYSIS ─────────────────────────────────
    print("\n[7/8] Running actor-level analysis...")
    build_actor_weekly(raw, weekly, COUNTRIES)
    profiles = compute_tactical_profiles(raw, COUNTRIES)
    jnim_ratios = compute_jnim_ratios(raw, COUNTRIES)
    actor_signal = compute_signal_by_actor(weekly, composite, outcome_incl,
                                           baseline_incl, LAGS, PRE_SIGNAL_LAGS)

    print(f"  Tactical profiles computed for: {', '.join(sorted(profiles.keys()))}")
    print(f"  JNIM ratios by country:")
    for c in sorted(jnim_ratios.keys()):
        r = jnim_ratios[c]
        ratio_str = f"{r['ratio']:.1f}:1" if r["ratio"] is not None else "KAFD only"
        print(f"    {c:<20} KAFD:IED = {ratio_str} (N={r['total']})")

    print(f"  Signal by actor:")
    for actor in sorted(actor_signal.keys(), key=lambda x: -actor_signal[x].get("incremental_t0", 0)):
        s = actor_signal[actor]
        print(f"    {actor:<12} incr={s['incremental_t0']}x  dist_id={s['district_id_t1']}x  (N={s['n_composite']})")

    # BF transition arc
    bf_years = jnim_ratios.get("Burkina Faso", {}).get("by_year", {})
    if bf_years:
        print(f"  BF transition arc:")
        for year, yd in sorted(bf_years.items()):
            ratio_str = f"{yd['ratio']:.1f}:1" if yd["ratio"] is not None else "0.0:1"
            print(f"    {year}: KAFD:IED = {ratio_str} (N={yd['total']})")

    # ── STEP 8: OUTPUT ─────────────────────────────────────────
    print("\n[8/8] Generating output JSON...")
    output = {
        "version": "L1-pipeline-v1",
        "data_source": str(acled_path),
        "total_events": len(filtered),
        "countries": len(COUNTRIES),
        "districts": concentration["districts_total"],
        "districts_with_composite": concentration["districts_with_composite"],
        "composite_weeks": len(composite),
        "kafd_ied_weeks": len(ki_keys),
        "ident_robustness": ident_result["ident_robustness"],
        "ident_pr_curve":   ident_result["ident_pr_curve"],
        "headline_exclusive": {
            "district_identification": metrics_excl["district_identification"],
            "temporal_escalation_t0": metrics_excl["temporal_escalation_t0"],
            "temporal_escalation_t1": metrics_excl["temporal_escalation_t1"],
            "baseline": metrics_excl["baseline"],
            "pre_signal_corridor": metrics_excl["pre_signal_corridor"],
        },
        "headline_inclusive": {
            "district_identification": metrics_incl["district_identification"],
            "temporal_escalation_t0": metrics_incl["temporal_escalation_t0"],
            "temporal_escalation_t1": metrics_incl["temporal_escalation_t1"],
            "baseline": metrics_incl["baseline"],
            "pre_signal_corridor": metrics_incl["pre_signal_corridor"],
        },
        "lead_lag_exclusive": {str(k): v for k, v in ll_excl.items()},
        "lead_lag_inclusive": {str(k): v for k, v in ll_incl.items()},
        "panel_regression_c4": panel_result,
        "exclusive_signal_test": excl_results,
        "sensitivity_threshold": thresh_sens,
        "sensitivity_region": region_sens,
        "concentration": concentration,
        "actor_signal": {k: v for k, v in actor_signal.items()},
    }

    out_path = Path(__file__).parent / "data" / "static" / "pipeline_output.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w") as f:
        json.dump(output, f, indent=2, default=str)

    elapsed = time.time() - t0
    print(f"\n  Output: {out_path}")
    print(f"  Pipeline completed in {elapsed:.1f} seconds")

    # ── ACCEPTANCE CRITERIA ────────────────────────────────────
    print(f"\n{'=' * 70}")
    print("ACCEPTANCE CRITERIA")
    print("=" * 70)

    checks = [
        ("P1.1  13 countries covered",
         len(set(r["country"] for r in filtered if r["country"] in COUNTRIES)) == 13),
        ("P1.3  ~1,503 districts",
         1400 <= concentration["districts_total"] <= 1600),
        ("P1.4  ~13,984 composite weeks",
         12000 <= len(composite) <= 16000),
        ("P1.5  KAFD+IED exclusive dist_id ~8.8x",
         8.0 <= metrics_excl["district_identification"] <= 9.5),
        ("P1.6  All alone rates <= 1.3x",
         all_alone_below),
        ("P1.7  Dose-response monotonic",
         monotonic),
        ("P1.8  Signal in CS, LCB, Coastal (>1.5x)",
         all(r["district_id"] > 1.5 for r in region_sens if r["region"] in ["Central Sahel", "Lake Chad Basin", "Coastal"])),
        ("P1.9  Clean baseline ~0.24 (excl)",
         0.20 <= metrics_excl["baseline"] <= 0.28),
        ("C4    Panel regression: temporal signal CONFIRMED",
         panel_result.get("status") == "CONFIRMED"),
    ]

    passed = 0
    for label, result in checks:
        status = "PASS" if result else "FAIL"
        print(f"  [{status}] {label}")
        if result:
            passed += 1

    print(f"\n  Result: {passed}/{len(checks)} acceptance criteria passed")

    return output


def _latest_acled_csv():
    csvs = sorted(RAW.glob("ACLED_Data_*.csv"))
    if not csvs:
        raise FileNotFoundError(
            f"No ACLED_Data_*.csv in {RAW}. Run `python -m src.ingest.acled_client` first."
        )
    return csvs[-1]


if __name__ == "__main__":
    acled_path = sys.argv[1] if len(sys.argv) > 1 else str(_latest_acled_csv())
    run(acled_path)
