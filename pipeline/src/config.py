"""TREMOR configuration constants."""
from pathlib import Path

ROOT = Path(__file__).parent.parent
DATA = ROOT / "data"
RAW = DATA / "raw"
PROCESSED = DATA / "processed"
STATIC = DATA / "static"

OUTCOME_TYPES = frozenset([
    "Armed clash", "Attack", "Remote explosive/landmine/IED",
    "Suicide bomb", "Shelling/artillery/missile attack",
])

TRACKED_TYPES = frozenset([
    "Abduction/forced disappearance", "Remote explosive/landmine/IED",
    "Armed clash", "Attack", "Suicide bomb",
    "Shelling/artillery/missile attack", "Sexual violence",
    "Looting/property destruction",
    "Government regains territory", "Non-state actor overtakes territory",
])

COUNTRIES = [
    "Burkina Faso", "Mali", "Niger",
    "Nigeria", "Cameroon", "Chad",
    "Togo", "Benin", "Ghana", "Ivory Coast",
    "Mauritania", "Senegal", "Guinea",
]

REGIONS = {
    "Burkina Faso": "Central Sahel", "Mali": "Central Sahel", "Niger": "Central Sahel",
    "Nigeria": "Lake Chad Basin", "Cameroon": "Lake Chad Basin", "Chad": "Lake Chad Basin",
    "Togo": "Coastal", "Benin": "Coastal", "Ghana": "Coastal", "Ivory Coast": "Coastal",
    "Mauritania": "Western", "Senegal": "Western", "Guinea": "Western",
}

COMPOSITE_MIN_TYPES = 2
CLEAN_BASELINE_SAMPLE = 8000
CLEAN_BASELINE_SEED = 42
LAGS = list(range(-4, 6))
PRE_SIGNAL_LAGS = [-4, -3, -2, -1]
BONFERRONI_TESTS = 49  # 44 original + 5 identification-robustness specs
BONFERRONI_THRESHOLD = 0.05 / BONFERRONI_TESTS
