"""Pipeline telemetry and health reporting."""
import json
import os
import argparse
from datetime import datetime, timezone
from pathlib import Path

from src.config import STATIC


def write_health(run_data):
    """Write pipeline health JSON."""
    health = {
        "last_successful_run": datetime.now(timezone.utc).isoformat(),
        "events_ingested_this_run": run_data.get("events_ingested", 0),
        "data_freshness_days": run_data.get("data_freshness_days", 0),
        "warnings": run_data.get("warnings", []),
        "errors": run_data.get("errors", []),
        "quarterly_refresh_last": run_data.get("quarterly_refresh_last"),
        "quarterly_discrepancies": run_data.get("quarterly_discrepancies", 0),
        "composite_weeks_detected": run_data.get("composite_weeks_detected", 0),
        "alerts_generated": run_data.get("alerts_generated", 0),
    }

    STATIC.mkdir(parents=True, exist_ok=True)
    out_path = STATIC / "pipeline_health.json"
    with open(out_path, "w") as f:
        json.dump(health, f, indent=2)

    print(f"Health written: {out_path}")
    return health


def report_to_supabase(run_data):
    """Post pipeline run data to Supabase pipeline_runs table."""
    supabase_url = os.environ.get("SUPABASE_URL")
    service_key = os.environ.get("SUPABASE_SERVICE_KEY")

    if not supabase_url or not service_key:
        print("WARNING: Supabase credentials not set. Skipping remote health report.")
        return

    import requests
    resp = requests.post(
        f"{supabase_url}/rest/v1/pipeline_runs",
        headers={
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Content-Type": "application/json",
            "Prefer": "return=minimal",
        },
        json={
            "run_type": run_data.get("run_type", "manual"),
            "started_at": run_data.get("started_at"),
            "completed_at": datetime.now(timezone.utc).isoformat(),
            "duration_seconds": run_data.get("duration_seconds", 0),
            "events_ingested": run_data.get("events_ingested", 0),
            "composite_weeks_detected": run_data.get("composite_weeks_detected", 0),
            "alerts_generated": run_data.get("alerts_generated", 0),
            "data_freshness_days": run_data.get("data_freshness_days", 0),
            "errors": run_data.get("errors", []),
            "warnings": run_data.get("warnings", []),
        },
        timeout=30,
    )
    if resp.ok:
        print("Pipeline run reported to Supabase")
    else:
        print(f"WARNING: Failed to report to Supabase: {resp.status_code}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--report-to-supabase", action="store_true")
    args = parser.parse_args()
    if args.report_to_supabase:
        report_to_supabase({})
