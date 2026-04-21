#!/usr/bin/env python3
"""Inject IDENT_ROBUSTNESS and IDENT_PR_CURVE constants into the research page.

Idempotent: reruns produce byte-identical output when inputs are unchanged.
Fails fast if the injection markers are not present in the HTML.

Usage:
    python inject_research_page.py <pipeline_output.json> <index.html>
"""
import json
import re
import sys


START_MARKER = "// >>> IDENT_ROBUSTNESS_INJECT_START"
END_MARKER = "// <<< IDENT_ROBUSTNESS_INJECT_END"


def build_block(data, indent="    "):
    ident = json.dumps(data["ident_robustness"], indent=2, sort_keys=True)
    pr = json.dumps(data["ident_pr_curve"], indent=2, sort_keys=True)
    # Re-indent the JSON blobs to sit inside the <script> tag cleanly.
    ident = "\n".join(indent + line for line in ident.splitlines())
    pr = "\n".join(indent + line for line in pr.splitlines())
    return (
        f"{indent}{START_MARKER} — do not edit by hand; written by "
        f"tremor/scripts/inject_research_page.py\n"
        f"{indent}const IDENT_ROBUSTNESS =\n{ident};\n"
        f"{indent}const IDENT_PR_CURVE =\n{pr};\n"
        f"{indent}{END_MARKER}"
    )


def inject(html, data):
    pattern = re.compile(
        r"^([ \t]*)" + re.escape(START_MARKER) + r".*?" + re.escape(END_MARKER),
        re.DOTALL | re.MULTILINE,
    )
    match = pattern.search(html)
    if not match:
        raise RuntimeError(
            "injection markers not found in HTML — "
            f"expected {START_MARKER!r} ... {END_MARKER!r}"
        )
    indent = match.group(1)
    replacement = build_block(data, indent=indent)
    # Match the surrounding file's line-ending style so splicing LF-only JSON
    # into a CRLF HTML does not leave mixed newlines.
    if "\r\n" in html:
        replacement = replacement.replace("\n", "\r\n")
    return html[: match.start()] + replacement + html[match.end():]


def main(argv):
    if len(argv) != 3:
        sys.stderr.write("usage: inject_research_page.py <json> <html>\n")
        return 2
    _, json_path, html_path = argv
    with open(json_path, encoding="utf-8") as f:
        data = json.load(f)
    # newline="" on the read preserves CRLF vs LF byte-for-byte so idempotent
    # rewrites do not silently convert line endings (Windows-authored HTML).
    with open(html_path, encoding="utf-8", newline="") as f:
        html = f.read()
    try:
        updated = inject(html, data)
    except RuntimeError as exc:
        sys.stderr.write(f"error: {exc}\n")
        return 1
    if updated != html:
        with open(html_path, "w", encoding="utf-8", newline="") as f:
            f.write(updated)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
