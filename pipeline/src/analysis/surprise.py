"""
Information-theoretic anomaly scoring (Olah).
For each district-week, compute -log(p) where p is the empirical
frequency of this event-type combination in this district's history.
"""
import math
from collections import defaultdict


def build_combination_history(weekly):
    """
    Build a lookup: geo_key -> {combination_hash -> count}.
    combination_hash = sorted, pipe-joined type names present.
    """
    history = defaultdict(lambda: defaultdict(int))
    for key, data in weekly.items():
        geo_key = data["geo_key"]
        types_present = sorted(st for st, c in data["types"].items() if c >= 1)
        if len(types_present) < 2:
            continue
        combo_hash = "|".join(types_present)
        history[geo_key][combo_hash] += 1
    return history


def compute_surprise(geo_key, types_present, history, max_surprise=10.0):
    """
    Surprise = -log2(p) where p = count(this combo in this district) / total combos in district.
    If combo never seen: surprise = max_surprise.
    If district never had any composite: surprise = max_surprise.
    """
    district_history = history.get(geo_key, {})
    total = sum(district_history.values())
    if total == 0:
        return max_surprise

    combo_hash = "|".join(sorted(types_present))
    count = district_history.get(combo_hash, 0)

    if count == 0:
        return max_surprise

    p = count / total
    return min(-math.log2(p), max_surprise)
