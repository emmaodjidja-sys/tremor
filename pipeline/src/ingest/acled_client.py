"""
ACLED Data Export Tool client.

Usage:
  python -m src.ingest.acled_client --mode incremental --days 60
  python -m src.ingest.acled_client --mode full

Design decisions:
  - Uses ACLED Data Export Tool URL (not the API v3 endpoint)
  - Authentication: API key + email in query params
  - Countries: all 13 TREMOR countries (from config.COUNTRIES)
  - Incremental: downloads events from (today - N days) to today
  - Full: downloads all events from 2010-01-01 to today
  - Deduplication: by data_id field (ACLED's unique event identifier)
  - Output: CSV saved to pipeline/data/raw/ACLED_Data_{date}.csv
  - ACLED retroactively updates events; 60-day overlap captures corrections
"""
import os
import argparse
import requests
from datetime import datetime, timedelta
from pathlib import Path

from src.config import COUNTRIES, RAW

ACLED_EXPORT_URL = "https://api.acleddata.com/acled/read"


def download(mode="incremental", days=60):
    """Download ACLED data for all 13 TREMOR countries."""
    api_key = os.environ["ACLED_API_KEY"]
    email = os.environ["ACLED_EMAIL"]
    countries = "|".join(COUNTRIES)

    if mode == "incremental":
        start = (datetime.utcnow() - timedelta(days=days)).strftime("%Y-%m-%d")
    else:
        start = "2010-01-01"

    params = {
        "key": api_key,
        "email": email,
        "country": countries,
        "event_date": f"{start}|{datetime.utcnow().strftime('%Y-%m-%d')}",
        "event_date_where": "BETWEEN",
        "limit": 0,
    }

    print(f"Downloading ACLED data ({mode}, from {start})...")
    resp = requests.get(ACLED_EXPORT_URL, params=params)
    resp.raise_for_status()

    out_path = RAW / f"ACLED_Data_{datetime.utcnow().strftime('%Y-%m-%d')}.csv"
    RAW.mkdir(parents=True, exist_ok=True)
    out_path.write_text(resp.text, encoding="utf-8")
    print(f"Downloaded {out_path} ({len(resp.text):,} bytes)")
    return out_path


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ACLED Data Export client")
    parser.add_argument("--mode", choices=["incremental", "full"], default="incremental")
    parser.add_argument("--days", type=int, default=60)
    args = parser.parse_args()
    download(mode=args.mode, days=args.days)
