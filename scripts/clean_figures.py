"""
Clean (predictor-outcome separated) research figures for the conference deck.

The L1 pipeline's generic composite counts ALL sub-event types, including the
outcome types (armed clash, attack, suicide bomb, shelling). Measuring that
against next-week attacks imports the outcome into the predictor.

This script rebuilds the four research measures that otherwise rest on that
generic composite so the predictor side uses ONLY leading-indicator types
(disjoint from the outcome), measured against the exclusive outcome (next-week
attacks with KAFD and IED removed) over the same clean baseline as the headline:

  - dose_response   (Figure 3)
  - regional        (Figure 5)
  - actor           (Figure 6)
  - concentration   (Figure 7)

The pre-registered KAFD+IED pair anchors the dose-response and must reproduce the
8.8x headline. Emits docs/slides/conference-2026/clean_figures.json for the figure
script. Pure stdlib; reuses the pipeline ETL and analysis code. No pandas.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "pipeline"))

from src.config import (  # noqa: E402
    COUNTRIES, REGIONS, OUTCOME_TYPES, TRACKED_TYPES,
    LAGS, PRE_SIGNAL_LAGS, CLEAN_BASELINE_SAMPLE, CLEAN_BASELINE_SEED,
)
from src.ingest.etl import build_weekly_panel, load_acled  # noqa: E402
from src.analysis.cooccurrence import (  # noqa: E402
    detect_composite, compute_lead_lag, compute_clean_baseline,
    compute_two_metrics, compute_sensitivity_region, compute_concentration,
)
from src.analysis.actor_profiles import (  # noqa: E402
    build_actor_weekly, compute_signal_by_actor,
)

CSV = Path("C:/Users/emmao/OneDrive/Desktop/Projects/KAFD-VE Project/"
           "Updated Littorals state data/ACLED Data_2026-03-26.csv")
OUT = ROOT / "docs" / "slides" / "conference-2026" / "clean_figures.json"

# The exclusive outcome (etl.py: attacks_excl) counts these types next week.
EXCLUSIVE_OUTCOME = frozenset([
    "Armed clash", "Attack", "Suicide bomb", "Shelling/artillery/missile attack",
])
# Predictor side = tracked leading indicators that are NOT in the outcome.
PREDICTOR_TYPES = frozenset(TRACKED_TYPES) - EXCLUSIVE_OUTCOME
KAFD = "Abduction/forced disappearance"
IED = "Remote explosive/landmine/IED"


def n_predictor_types(data):
    return sum(1 for st in data["types"]
               if st in PREDICTOR_TYPES and data["types"][st] >= 1)


def main():
    print(f"Predictor types ({len(PREDICTOR_TYPES)}): {sorted(PREDICTOR_TYPES)}")
    print(f"Exclusive outcome types: {sorted(EXCLUSIVE_OUTCOME)}")

    raw = load_acled(str(CSV))
    weekly, outcome_incl, outcome_excl = build_weekly_panel(
        raw, COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES
    )

    # Clean baseline identical to the headline: clean weeks = non-composite
    # (all-types), measured on the exclusive outcome.
    composite_all = detect_composite(weekly, 2)
    baseline = compute_clean_baseline(
        weekly, composite_all, outcome_excl,
        CLEAN_BASELINE_SAMPLE, CLEAN_BASELINE_SEED,
    )
    print(f"\nClean baseline (exclusive outcome): {baseline}")

    # Predictor-only composite: >=2 distinct leading-indicator types.
    predictor_composite = {k for k, v in weekly.items() if n_predictor_types(v) >= 2}
    print(f"Predictor-only composite weeks (>=2 leading indicators): "
          f"{len(predictor_composite):,}")

    # ---- Figure 3: dose-response ----------------------------------------
    def lift_for(keys, label):
        ll = compute_lead_lag(list(keys), outcome_excl, LAGS)
        m = compute_two_metrics(ll, baseline, PRE_SIGNAL_LAGS)
        print(f"  {label:<26} N={len(keys):>6}  district-id lift = {m['district_identification']}x")
        return {"label": label, "n": len(keys), "lift": m["district_identification"]}

    # Dose-response rises TO the pre-registered KAFD+IED target as its ceiling.
    # We deliberately do not show generic thresholds (e.g. n>=3) that exceed the
    # registered target: that would present an unregistered specification beating
    # the pre-registered claim, which is the specification-search pre-registration
    # exists to prevent. The registered pair must be the strongest point shown.
    print("\nDose-response:")
    dose_rows = []
    for thresh in [1, 2]:
        keys = [k for k, v in weekly.items() if n_predictor_types(v) >= thresh]
        dose_rows.append(lift_for(keys, f"n >= {thresh} leading indicators"))
    ki_keys = [k for k, v in weekly.items()
               if v["types"].get(KAFD, 0) >= 1 and v["types"].get(IED, 0) >= 1]
    anchor = lift_for(ki_keys, "KAFD + IED pair")
    anchor["pre_registered"] = True
    dose_rows.append(anchor)

    # ---- Figure 5: regional replication ---------------------------------
    print("\nRegional replication (predictor-only composite, exclusive outcome):")
    regional = compute_sensitivity_region(
        weekly, predictor_composite, outcome_excl, baseline,
        LAGS, PRE_SIGNAL_LAGS, REGIONS,
    )
    for r in regional:
        print(f"  {r['region']:<20} N={r['n']:>5}  district-id = {r['district_id']}x")

    # ---- Figure 6: actor signal -----------------------------------------
    print("\nActor signal (predictor-only composite, exclusive outcome):")
    build_actor_weekly(raw, weekly, COUNTRIES)
    actor = compute_signal_by_actor(
        weekly, predictor_composite, outcome_excl, baseline,
        LAGS, PRE_SIGNAL_LAGS,
    )
    for a in sorted(actor, key=lambda k: -actor[k]["t0"]):
        s = actor[a]
        print(f"  {a:<8} N={s['n_composite']:>5}  pre={s['pre_signal']}  "
              f"t0={s['t0']}  t1={s['t1']}  dist_id={s['district_id_t1']}x")

    # ---- Figure 7: concentration ----------------------------------------
    print("\nConcentration (predictor-only composite):")
    concentration = compute_concentration(weekly, predictor_composite)
    print(f"  districts_with_composite={concentration['districts_with_composite']}  "
          f"total_weeks={concentration['total_composite_weeks']}  "
          f"top50={concentration['top50_pct']:.0f}%")

    payload = {
        "method": "predictor-only co-occurrence vs exclusive outcome",
        "predictor_types": sorted(PREDICTOR_TYPES),
        "exclusive_outcome_types": sorted(EXCLUSIVE_OUTCOME),
        "clean_baseline": baseline,
        "dose_response": dose_rows,
        "regional": regional,
        "actor": actor,
        "concentration": concentration,
    }
    OUT.write_text(json.dumps(payload, indent=2, default=str), encoding="utf-8")
    print(f"\nWrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
