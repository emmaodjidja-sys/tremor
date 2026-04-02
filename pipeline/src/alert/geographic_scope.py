"""Spillover district detection for alert geographic scope."""


def identify_spillover_districts(geo_key, neighbour_matrix, outcome_lookup,
                                 baseline, week, threshold=1.5):
    """
    For an alerting district, check neighbours for elevated attack rates.

    Parameters:
      geo_key: the alerting district's geo_key
      neighbour_matrix: dict geo_key -> {'contiguous': [...], '50km': [...], '100km': [...]}
      outcome_lookup: dict (country, admin2, week) -> attack count
      baseline: clean baseline attack rate
      week: ISO week string
      threshold: multiplier above baseline to flag as spillover (default 1.5x)

    Returns: list of dicts with geo_key, distance_band, elevation_ratio
    """
    if not neighbour_matrix:
        return []

    neighbours = neighbour_matrix.get(geo_key, {})
    spillover = []

    for band in ["contiguous", "50km", "100km"]:
        for n_geo_key in neighbours.get(band, []):
            parts = n_geo_key.split("_", 1)
            if len(parts) != 2:
                continue
            country, admin2 = parts
            attacks = outcome_lookup.get((country, admin2, week), 0)
            if baseline > 0 and attacks / baseline >= threshold:
                spillover.append({
                    "geo_key": n_geo_key,
                    "distance_band": band,
                    "elevation_ratio": round(attacks / baseline, 2),
                })

    return spillover
