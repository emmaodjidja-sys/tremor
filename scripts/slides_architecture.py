"""
TREMOR conference architecture plate (Data for Peace, 2026).

Journal-grade system diagram in the same visual system as the research plates:
Garamond typography, deep-ink ground, Renaissance-pigment accents,
hairline rules, Tufte minimalism.
"""

from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib import rcParams
from matplotlib.lines import Line2D
from matplotlib.patches import FancyArrowPatch, FancyBboxPatch, Rectangle

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "slides" / "conference-2026" / "diagrams"
OUT.mkdir(parents=True, exist_ok=True)

# Same design system as slides_figures.py
INK = "#0d1117"
PAPER = "#ede4d3"
MUTED = "#8a8473"
FAINT = "#3a3a3a"
RULE = "#5b5448"
OCHRE = "#c08a3e"
TEAL = "#3f7d75"
OXBLOOD = "#6c3232"
MULBERRY = "#7d537a"
GOLDLEAF = "#b89d5a"
SLATE = "#5e6b73"
INDIGO = "#2c4263"

rcParams.update({
    "figure.facecolor": INK,
    "axes.facecolor": INK,
    "savefig.facecolor": INK,
    "text.color": PAPER,
    "font.family": "Garamond",
    "font.serif": ["Garamond", "EB Garamond", "Cambria", "DejaVu Serif"],
    "pdf.fonttype": 42,
})


def card(ax, x, y, w, h, head, lines, accent, sub=None):
    """Specification card: thin rule, accent dot, head, italic body."""
    # Hairline rectangle
    ax.add_patch(Rectangle((x, y), w, h, facecolor=INK,
                            edgecolor=RULE, linewidth=0.5))
    # Top rule emphasized in accent
    ax.plot([x, x + w], [y + h, y + h], color=accent, linewidth=1.2)
    # Head
    ax.text(x + 0.012, y + h - 0.022, head,
            color=PAPER, fontsize=12, family="Garamond")
    if sub:
        ax.text(x + 0.012, y + h - 0.045, sub,
                color=MUTED, fontsize=9.5, fontstyle="italic",
                family="Garamond")
    # Body lines
    body_top = y + h - (0.052 if sub else 0.035)
    for i, line in enumerate(lines):
        ax.text(x + 0.012, body_top - 0.026 - i * 0.022, line,
                color=MUTED, fontsize=9.5, fontstyle="italic",
                family="Garamond")


def layer_label(ax, x, y, w, h, roman, name, accent):
    """Layer band: deep accent rule + roman numeral + label."""
    ax.add_patch(Rectangle((x, y), w, h, facecolor=INK,
                            edgecolor="none"))
    ax.plot([x, x + w * 0.85], [y + h / 2, y + h / 2],
            color=accent, linewidth=1.0)
    ax.text(x + 0.005, y + h / 2 + 0.012, roman,
            color=accent, fontsize=22, family="Garamond",
            fontstyle="italic", va="center")
    ax.text(x + 0.005, y + h / 2 - 0.016, name,
            color=PAPER, fontsize=10.5, family="Garamond",
            va="center")


def hair_arrow(ax, x1, y1, x2, y2, color=RULE, label=None,
                label_offset=(0.005, 0.005)):
    ax.add_patch(FancyArrowPatch(
        (x1, y1), (x2, y2),
        arrowstyle="-|>", mutation_scale=10,
        linewidth=0.7, color=color,
        connectionstyle="arc3,rad=0",
    ))
    if label:
        mx, my = (x1 + x2) / 2 + label_offset[0], (y1 + y2) / 2 + label_offset[1]
        ax.text(mx, my, label, color=MUTED, fontsize=9,
                fontstyle="italic", family="Garamond")


def main():
    fig = plt.figure(figsize=(15, 10.5))
    ax = fig.add_axes([0, 0, 1, 1])
    ax.set_xlim(0, 1)
    ax.set_ylim(0, 1)
    ax.axis("off")

    # ---- Masthead ----
    ax.text(0.05, 0.96, "Figure 8", color=GOLDLEAF, fontsize=10,
            fontstyle="italic", family="Garamond")
    ax.text(0.05, 0.925, "System architecture",
            color=PAPER, fontsize=24, family="Garamond")
    ax.text(0.05, 0.892,
            "A three-layer model that connects ACLED conflict-event data to district-level operator decision-making and leadership escalation.",
            color=MUTED, fontsize=11.5, fontstyle="italic", family="Garamond")
    ax.plot([0.05, 0.95], [0.878, 0.878], color=RULE, linewidth=0.5)

    # ---- Layout grid ----
    LX = 0.05            # left margin
    GAP = 0.012          # card gap
    LAYER_W = 0.10       # layer label band width
    REST_W = 1 - LX - LX - LAYER_W - GAP
    COL_W = (REST_W - 3 * GAP) / 4

    # Row Y positions
    row_h = 0.165
    rows = [
        ("I",  "DETECT",  OCHRE,    0.66),
        ("II", "ALERT",   TEAL,     0.46),
        ("III","RESPOND", MULBERRY, 0.26),
    ]

    # ---- L1 DETECT ----
    layer_label(ax, LX, rows[0][3], LAYER_W, row_h, rows[0][0], rows[0][1], rows[0][2])
    bx = LX + LAYER_W + GAP
    card(ax, bx + 0 * (COL_W + GAP), rows[0][3], COL_W, row_h,
         "ACLED feed",
         ["100,184 events",
          "13 countries", "2010 to 2025",
          "Weekly extract"], OCHRE,
         sub="conflict event corpus")
    card(ax, bx + 1 * (COL_W + GAP), rows[0][3], COL_W, row_h,
         "Composite detection",
         ["Python pipeline",
          "Co-occurrence (n >= 2)",
          "Lead-lag, sensitivity",
          "Calibration, surprise"], OCHRE,
         sub="signal extraction")
    card(ax, bx + 2 * (COL_W + GAP), rows[0][3], COL_W, row_h,
         "Pipeline output",
         ["pipeline_output.json",
          "Per-district scores",
          "Validation metrics",
          "Headline indicators"], OCHRE,
         sub="versioned data product")
    card(ax, bx + 3 * (COL_W + GAP), rows[0][3], COL_W, row_h,
         "Research instruments",
         ["8.8x district-id lift",
          "1.18x temporal lift",
          "Pre-registered charter",
          "Reproducible plates"], OCHRE,
         sub="pre-registered analyses")

    # ---- L2 ALERT ----
    layer_label(ax, LX, rows[1][3], LAYER_W, row_h, rows[1][0], rows[1][1], rows[1][2])
    card(ax, bx + 0 * (COL_W + GAP), rows[1][3], COL_W, row_h,
         "Supabase Postgres",
         ["alerts + responses",
          "alert_escalations",
          "row-level security",
          "scheduled jobs"], TEAL,
         sub="authenticated data layer")
    card(ax, bx + 1 * (COL_W + GAP), rows[1][3], COL_W, row_h,
         "Edge functions",
         ["alert-processor",
          "escalate-alert",
          "dead-man-switch",
          "push-sender, ussd-handler"], TEAL,
         sub="Deno runtime")
    card(ax, bx + 2 * (COL_W + GAP), rows[1][3], COL_W, row_h,
         "Fanout channels",
         ["ntfy.sh push",
          "Africa's Talking SMS",
          "Africa's Talking USSD",
          "Resend email"], TEAL,
         sub="notification surface")
    card(ax, bx + 3 * (COL_W + GAP), rows[1][3], COL_W, row_h,
         "Two-tier topics",
         ["tremor-alerts-eo",
          "tremor-escalations-eo",
          "Operator + leadership",
          "Separate handsets"], TEAL,
         sub="role-separated routing")

    # ---- L3 RESPOND ----
    layer_label(ax, LX, rows[2][3], LAYER_W, row_h, rows[2][0], rows[2][1], rows[2][2])
    card(ax, bx + 0 * (COL_W + GAP), rows[2][3], COL_W, row_h,
         "Operator dashboard",
         ["React, Vite, Zustand",
          "DistrictMap (Leaflet)",
          "Alert list and severity",
          "Bilingual EN / FR"], MULBERRY,
         sub="situational interface")
    card(ax, bx + 1 * (COL_W + GAP), rows[2][3], COL_W, row_h,
         "Four-step dossier",
         ["1. Briefing, classification",
          "2. Verification record",
          "3. Historical hit-rate",
          "4. Decide  ·  Escalate"], MULBERRY,
         sub="decision protocol")
    card(ax, bx + 2 * (COL_W + GAP), rows[2][3], COL_W, row_h,
         "Decision capture",
         ["alert_responses",
          "alert_escalations",
          "Severity, priority logged",
          "Operator + leadership"], MULBERRY,
         sub="audit trail")
    card(ax, bx + 3 * (COL_W + GAP), rows[2][3], COL_W, row_h,
         "Validation report",
         ["Quarterly cadence",
          "Contamination-aware",
          "TPR, FPR, PPV",
          "Beneficiary impact"], MULBERRY,
         sub="learning loop")

    # ---- Vertical hand-offs between layers ----
    mid_col_center = bx + 1.5 * COL_W + GAP
    hair_arrow(ax, mid_col_center, rows[0][3], mid_col_center, rows[1][3] + row_h,
               color=MUTED, label="pipeline_output.json",
               label_offset=(0.012, 0.012))
    hair_arrow(ax, mid_col_center, rows[1][3], mid_col_center, rows[2][3] + row_h,
               color=MUTED, label="authenticated API + realtime",
               label_offset=(0.012, 0.012))

    # ---- Design principles rail (footer plate) ----
    foot_y = 0.05
    foot_h = 0.16
    ax.add_patch(Rectangle((0.05, foot_y), 0.90, foot_h,
                            facecolor=INK, edgecolor=RULE, linewidth=0.5))
    ax.plot([0.05, 0.95], [foot_y + foot_h, foot_y + foot_h],
            color=GOLDLEAF, linewidth=0.7)
    ax.text(0.057, foot_y + foot_h - 0.025, "Design principles",
            color=PAPER, fontsize=13, family="Garamond")
    ax.text(0.057, foot_y + foot_h - 0.05,
            "Constraints that the system is built to satisfy. Each maps to a concrete design choice above.",
            color=MUTED, fontsize=10, fontstyle="italic", family="Garamond")

    principles = [
        ("Contamination-aware",
         "Interventions logged on the alert. Validation\nseparates clean from contaminated outcomes."),
        ("Two-tier escalation",
         "Operators decide locally. Leadership receives a\nseparate channel only when explicitly escalated."),
        ("Bilingual + offline-aware",
         "English and French throughout. USSD fallback\nfor low-bandwidth field response."),
        ("Audit and pre-registration",
         "Every alert, response and escalation logged.\nResearch charter pre-registered before analysis."),
    ]
    col_w_p = 0.90 / 4
    for i, (head, body) in enumerate(principles):
        x = 0.057 + i * col_w_p
        # Number-prefix in italic
        ax.text(x, foot_y + 0.075, head,
                color=PAPER, fontsize=11.5, family="Garamond")
        ax.text(x, foot_y + 0.045, body,
                color=MUTED, fontsize=10, fontstyle="italic",
                family="Garamond")
        if i > 0:
            ax.plot([x - 0.012, x - 0.012], [foot_y + 0.02, foot_y + foot_h - 0.035],
                    color=FAINT, linewidth=0.4)

    # ---- Footer line ----
    ax.plot([0.05, 0.95], [0.035, 0.035], color=RULE, linewidth=0.4)
    ax.text(0.05, 0.018,
            "Source: TREMOR repository at commit HEAD. Layer naming follows three-layer detect / alert / respond model.",
            color=MUTED, fontsize=9, fontstyle="italic", family="Garamond")
    ax.text(0.95, 0.018, "TREMOR  ·  Data for Peace, 2026",
            color=MUTED, fontsize=9, ha="right",
            fontstyle="italic", family="Garamond")

    out = OUT / "architecture.png"
    fig.savefig(out, dpi=240, bbox_inches="tight", facecolor=INK,
                pad_inches=0.25)
    plt.close(fig)
    print(f"wrote {out.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
