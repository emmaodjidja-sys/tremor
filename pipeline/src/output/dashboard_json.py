"""Versioned JSON output for dashboard consumption."""
import json
from datetime import datetime, timezone
from pathlib import Path

from src.config import STATIC


def write_dashboard_json(pipeline_output, current_week=None):
    """Write versioned dashboard JSON from pipeline output."""
    if current_week is None:
        now = datetime.now(timezone.utc)
        iso = now.isocalendar()
        current_week = f"{iso[0]}-W{iso[1]:02d}"

    dashboard = {
        "version": current_week,
        "last_updated": datetime.now(timezone.utc).isoformat(),
        "period": {
            "start": "2010-01-01",
            "end": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
        },
        "summary": {
            "total_events": pipeline_output.get("total_events", 0),
            "countries": pipeline_output.get("countries", 0),
            "admin2_count": pipeline_output.get("districts", 0),
            "districts_with_composite": pipeline_output.get("districts_with_composite", 0),
            "total_composite_weeks": pipeline_output.get("composite_weeks", 0),
        },
        "headline_metrics": {
            "district_identification_exclusive": pipeline_output.get("headline_exclusive", {}).get("district_identification"),
            "district_identification_inclusive": pipeline_output.get("headline_inclusive", {}).get("district_identification"),
            "temporal_escalation_t0_exclusive": pipeline_output.get("headline_exclusive", {}).get("temporal_escalation_t0"),
            "temporal_escalation_t0_inclusive": pipeline_output.get("headline_inclusive", {}).get("temporal_escalation_t0"),
            "clean_baseline_exclusive": pipeline_output.get("headline_exclusive", {}).get("baseline"),
            "clean_baseline_inclusive": pipeline_output.get("headline_inclusive", {}).get("baseline"),
        },
        "lead_lag": pipeline_output.get("lead_lag_exclusive", {}),
        "sensitivity": {
            "threshold": pipeline_output.get("sensitivity_threshold", []),
            "region": pipeline_output.get("sensitivity_region", []),
        },
        "concentration": pipeline_output.get("concentration", {}),
    }

    STATIC.mkdir(parents=True, exist_ok=True)

    out_path = STATIC / f"dashboard_{current_week}.json"
    with open(out_path, "w") as f:
        json.dump(dashboard, f, indent=2)

    manifest_path = STATIC / "manifest.json"
    if manifest_path.exists():
        with open(manifest_path) as f:
            manifest = json.load(f)
    else:
        manifest = {"latest": None, "snapshots": [], "pipeline_health": "pipeline_health.json"}

    manifest["latest"] = current_week
    if current_week not in manifest["snapshots"]:
        manifest["snapshots"].insert(0, current_week)
    manifest["snapshots"] = manifest["snapshots"][:12]

    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)

    print(f"Dashboard JSON written: {out_path}")
    return out_path
