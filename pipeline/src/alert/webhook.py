"""HMAC-signed POST to Supabase Edge Function for alert dispatch."""
import os
import json
import hmac
import hashlib
import requests


def dispatch_alerts(alerts, pipeline_run_id=None):
    """
    Send alerts to the Supabase alert-processor Edge Function.

    Parameters:
      alerts: list of alert dicts
      pipeline_run_id: UUID of the current pipeline run

    Returns: list of response dicts with status codes
    """
    webhook_url = os.environ.get("WEBHOOK_URL")
    webhook_secret = os.environ.get("WEBHOOK_SECRET")

    if not webhook_url or not webhook_secret:
        print("WARNING: WEBHOOK_URL or WEBHOOK_SECRET not set. Skipping dispatch.")
        return []

    results = []
    for alert in alerts:
        alert["pipeline_run_id"] = pipeline_run_id
        payload = json.dumps(alert, default=str)

        signature = hmac.new(
            webhook_secret.encode(),
            payload.encode(),
            hashlib.sha256,
        ).hexdigest()

        headers = {
            "Content-Type": "application/json",
            "X-Tremor-Signature": f"sha256={signature}",
        }

        try:
            resp = requests.post(webhook_url, data=payload, headers=headers, timeout=30)
            results.append({
                "alert_geo_key": alert.get("geo_key"),
                "status": resp.status_code,
                "ok": resp.ok,
            })
        except requests.RequestException as e:
            results.append({
                "alert_geo_key": alert.get("geo_key"),
                "status": 0,
                "ok": False,
                "error": str(e),
            })

    dispatched = sum(1 for r in results if r["ok"])
    print(f"Dispatched {dispatched}/{len(results)} alerts via webhook")
    return results


if __name__ == "__main__":
    print("Usage: called from pipeline.py after alert generation")
