"""
Alert severity classification.
Build Spec Section 5.2 / Architecture Section 5.2.

WATCH:    Historical composite, not this week. baseline_multiplier 2-5x.
ELEVATED: Composite detected (2+ types). multiplier < 5x OR first composite.
HIGH:     3+ types, OR multiplier >= 5x, OR ELEVATED + novelty modifier (R4).
CRITICAL: 4+ types AND multiplier >= 5x, OR simultaneous HIGH in contiguous districts.
"""

SEVERITY_ORDER = ["watch", "elevated", "high", "critical"]


def classify_severity(composite_types, baseline_multiplier, is_novel,
                      contiguous_high_count=0):
    """
    Classify alert severity based on composite profile.

    Parameters:
      composite_types: number of distinct co-occurring types this week
      baseline_multiplier: district's historical attack rate / clean baseline
      is_novel: True if no composite weeks in trailing 12 months (R4)
      contiguous_high_count: number of contiguous districts also at HIGH

    Returns: one of 'watch', 'elevated', 'high', 'critical'
    """
    if (composite_types >= 4 and baseline_multiplier >= 5.0) or contiguous_high_count >= 2:
        return "critical"

    if composite_types >= 3 or baseline_multiplier >= 5.0:
        if is_novel:
            return "critical"
        return "high"

    if is_novel:
        return "high"

    return "elevated"
