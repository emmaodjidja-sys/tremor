"""
Quarterly full rebuild + discrepancy comparison (D1 resolution).
Rebuilds the weekly panel from the complete 2010-present dataset,
then compares with the incrementally maintained panel.
Any discrepancies are logged for investigation.
"""
import json
import argparse
from pathlib import Path
from datetime import datetime

from src.config import COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES, STATIC, PROCESSED
from src.ingest.etl import load_acled, build_weekly_panel


def full_rebuild(acled_path):
    """Rebuild panel from scratch on complete dataset."""
    print(f"Full rebuild from {acled_path}...")
    raw = load_acled(acled_path)
    weekly, outcome_incl, outcome_excl = build_weekly_panel(
        raw, COUNTRIES, OUTCOME_TYPES, TRACKED_TYPES
    )
    print(f"Full rebuild complete: {len(weekly):,} district-weeks")
    return weekly, outcome_incl, outcome_excl


def compare_panels(full_weekly, incremental_weekly):
    """Compare full rebuild panel with incrementally maintained panel."""
    discrepancies = []

    full_keys = set(full_weekly.keys())
    incr_keys = set(incremental_weekly.keys())

    only_full = full_keys - incr_keys
    only_incr = incr_keys - full_keys

    if only_full:
        discrepancies.append({
            "type": "missing_in_incremental",
            "count": len(only_full),
            "sample": list(only_full)[:10],
        })

    if only_incr:
        discrepancies.append({
            "type": "extra_in_incremental",
            "count": len(only_incr),
            "sample": list(only_incr)[:10],
        })

    shared = full_keys & incr_keys
    attack_mismatches = 0
    for key in shared:
        if full_weekly[key]["attacks"] != incremental_weekly[key]["attacks"]:
            attack_mismatches += 1

    if attack_mismatches > 0:
        discrepancies.append({
            "type": "attack_count_mismatch",
            "count": attack_mismatches,
        })

    report = {
        "timestamp": datetime.utcnow().isoformat(),
        "full_panel_size": len(full_keys),
        "incremental_panel_size": len(incr_keys),
        "discrepancy_count": sum(d["count"] for d in discrepancies),
        "discrepancies": discrepancies,
    }

    report_path = STATIC / "quarterly_discrepancy_report.json"
    STATIC.mkdir(parents=True, exist_ok=True)
    with open(report_path, "w") as f:
        json.dump(report, f, indent=2, default=str)

    print(f"Discrepancy report: {report_path}")
    print(f"  Total discrepancies: {report['discrepancy_count']}")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Quarterly full refresh")
    parser.add_argument("full_path", help="Path to full ACLED dataset CSV")
    parser.add_argument("--compare", help="Path to incremental panel for comparison")
    args = parser.parse_args()

    weekly, _, _ = full_rebuild(args.full_path)
    if args.compare:
        print("Comparison requires loading incremental panel — not yet implemented for Parquet.")
