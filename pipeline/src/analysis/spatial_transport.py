"""
Wasserstein optimal transport for spatial conflict diffusion (Villani).
Computes the 1-Wasserstein distance between consecutive periods' violence
distributions across districts, and the transport plan showing
direction of conflict movement.

Run monthly, not weekly. Output is a strategic intelligence product.
Uses ot.emd (exact solver), NOT ot.sinkhorn (regularised) — per Roundtable post-action #3.
"""
import numpy as np


def compute_transport_map(attack_mass_period1, attack_mass_period2, cost_matrix):
    """
    Compute the Wasserstein transport plan between two periods.

    Parameters:
      attack_mass_period1: np.array of attack counts per district for period 1
      attack_mass_period2: np.array of attack counts per district for period 2
      cost_matrix: np.array (n_districts x n_districts) of pairwise boundary-to-boundary distances

    Returns:
      dict with:
        distance: scalar Wasserstein distance
        plan: list of (source_idx, target_idx, mass) triples
    """
    try:
        import ot
    except ImportError:
        return {"error": "POT library not installed. pip install POT"}

    total1 = attack_mass_period1.sum()
    total2 = attack_mass_period2.sum()

    if total1 == 0 or total2 == 0:
        return {"distance": 0.0, "plan": [], "note": "One period has zero attacks"}

    a = attack_mass_period1 / total1
    b = attack_mass_period2 / total2

    transport_plan = ot.emd(a, b, cost_matrix)
    distance = np.sum(transport_plan * cost_matrix)

    flows = []
    threshold = 1e-6
    for i in range(len(a)):
        for j in range(len(b)):
            if transport_plan[i, j] > threshold:
                flows.append({
                    "source_idx": int(i),
                    "target_idx": int(j),
                    "mass": float(round(transport_plan[i, j], 6)),
                })

    flows.sort(key=lambda x: -x["mass"])
    flows = flows[:20]

    return {
        "distance": float(round(distance, 4)),
        "plan": flows,
        "total_attacks_period1": int(total1),
        "total_attacks_period2": int(total2),
    }
