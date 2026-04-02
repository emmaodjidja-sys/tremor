"""Monthly Wasserstein transport map output for dashboard strategic view."""
import json
from pathlib import Path

from src.config import STATIC


def write_transport_map(transport_result, district_names, period_label):
    """
    Write the transport map result to a JSON file for the dashboard.

    Parameters:
      transport_result: output from compute_transport_map
      district_names: list of district name strings (indexed same as arrays)
      period_label: string like "2026-03" for the month
    """
    if "error" in transport_result:
        return transport_result

    output = {
        "period": period_label,
        "wasserstein_distance": transport_result["distance"],
        "total_attacks_period1": transport_result["total_attacks_period1"],
        "total_attacks_period2": transport_result["total_attacks_period2"],
        "flows": [],
    }

    for flow in transport_result["plan"]:
        output["flows"].append({
            "source": district_names[flow["source_idx"]],
            "target": district_names[flow["target_idx"]],
            "mass": flow["mass"],
        })

    out_path = STATIC / f"transport_map_{period_label}.json"
    STATIC.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w") as f:
        json.dump(output, f, indent=2)

    return output
