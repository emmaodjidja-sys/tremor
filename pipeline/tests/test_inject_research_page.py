"""Tests for the research-page injector."""
import json
from pathlib import Path
import subprocess
import sys


FIXTURE_HTML = """\
<html>
<script>
const OTHER = 1;
// >>> IDENT_ROBUSTNESS_INJECT_START — do not edit by hand; written by tremor/scripts/inject_research_page.py
const IDENT_ROBUSTNESS = {};
const IDENT_PR_CURVE = [];
// <<< IDENT_ROBUSTNESS_INJECT_END
const TRAILING = 2;
</script>
</html>
"""


FIXTURE_JSON = {
    "ident_robustness": {
        "1": {"tp": 1, "fp": 2, "tn": 3, "fn": 4,
              "precision": 0.33, "recall": 0.20, "f1": 0.25, "lift": 6.0,
              "flagged": 3, "high_violence": 5, "excluded": 0, "p_value": 0.001},
        "2": {"tp": 2, "fp": 1, "tn": 4, "fn": 3,
              "precision": 0.66, "recall": 0.40, "f1": 0.50, "lift": 8.8,
              "flagged": 3, "high_violence": 5, "excluded": 0, "p_value": 0.0005},
    },
    "ident_pr_curve": [
        {"n": 1, "precision": 0.33, "recall": 0.20},
        {"n": 2, "precision": 0.66, "recall": 0.40},
    ],
}


def _run_injector(json_path, html_path):
    script = Path(__file__).parent.parent / "scripts" / "inject_research_page.py"
    return subprocess.run(
        [sys.executable, str(script), str(json_path), str(html_path)],
        check=True, capture_output=True, text=True,
    )


def test_injector_writes_constants(tmp_path):
    html = tmp_path / "index.html"
    html.write_text(FIXTURE_HTML, encoding="utf-8")
    js = tmp_path / "pipeline.json"
    js.write_text(json.dumps(FIXTURE_JSON), encoding="utf-8")

    _run_injector(js, html)

    result = html.read_text(encoding="utf-8")
    # Constants populated.
    assert '"lift": 8.8' in result
    assert '"n": 2' in result
    # Markers preserved.
    assert "IDENT_ROBUSTNESS_INJECT_START" in result
    assert "IDENT_ROBUSTNESS_INJECT_END" in result
    # Surrounding content untouched.
    assert "const OTHER = 1;" in result
    assert "const TRAILING = 2;" in result


def test_injector_is_idempotent(tmp_path):
    html = tmp_path / "index.html"
    html.write_text(FIXTURE_HTML, encoding="utf-8")
    js = tmp_path / "pipeline.json"
    js.write_text(json.dumps(FIXTURE_JSON), encoding="utf-8")

    _run_injector(js, html)
    first = html.read_text(encoding="utf-8")
    _run_injector(js, html)
    second = html.read_text(encoding="utf-8")

    assert first == second, "second run should produce byte-identical output"


def test_injector_fails_without_markers(tmp_path):
    html = tmp_path / "index.html"
    html.write_text("<html><script>no markers here</script></html>", encoding="utf-8")
    js = tmp_path / "pipeline.json"
    js.write_text(json.dumps(FIXTURE_JSON), encoding="utf-8")

    result = subprocess.run(
        [sys.executable,
         str(Path(__file__).parent.parent / "scripts" / "inject_research_page.py"),
         str(js), str(html)],
        capture_output=True, text=True,
    )
    assert result.returncode != 0
    assert "marker" in result.stderr.lower()
