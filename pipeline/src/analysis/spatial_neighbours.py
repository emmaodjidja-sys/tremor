"""
Spatial spillover analysis (N11, restored from v1.0).
When a composite week fires in district A, compute mean attacks
in neighbouring districts at lags 0-3. Compare to neighbours' baseline.
If elevation > 1.5x, populate spillover_districts in the alert record.

Uses boundary-to-boundary minimum distance (G1), not centroid distance.
"""
from src.ingest.etl import next_week


def compute_neighbour_elevation(weekly, composite_keys, neighbour_matrix,
                                outcome_lookup, baseline, lags=None):
    """
    Parameters:
      weekly: the panel dict
      composite_keys: set of composite (country, admin2, week) keys
      neighbour_matrix: dict geo_key -> {
        'contiguous': [geo_keys],
        '50km': [geo_keys],
        '100km': [geo_keys]
      }
      Pre-computed once from admin2 boundaries using geopandas.
      outcome_lookup: dict (country, admin2, week) -> attack count
      baseline: clean baseline attack rate
      lags: list of lag positions to check (default [0, 1, 2, 3])

    Returns: for each composite district-week, a list of spillover districts
    with their elevation ratios.
    """
    if lags is None:
        lags = [0, 1, 2, 3]

    raise NotImplementedError(
        "Spatial neighbour analysis requires pre-computed boundary distance matrix. "
        "Build with geopandas from admin2 boundaries shapefile."
    )
