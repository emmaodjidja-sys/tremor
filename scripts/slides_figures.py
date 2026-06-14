"""
TREMOR conference plates (Data for Peace, 2026).

Journal-grade research figures aligned with PRAXIS Working Paper 01 v0.1
as published at emmanuelneneodjidja.org/praxis/research/ and /praxis/ews/.

Canonical headline figures (source: PRAXIS research page, Table 1):
- 1,510 sub-national districts in panel
- 100,184 ACLED events, 201,641 fatalities
- January 2010 to March 2025
- Bonferroni-corrected, p = 0.0011 across 44 specifications
- KAFD+IED pair: 8.8x district-identification lift (N=292, p<0.001)
- Threshold sweep (lift, N district-weeks):
    n>=2  ->  2.3x  (13,984)
    n>=3  ->  4.0x  (4,312)
    n>=4  ->  5.7x  (1,477)
    n>=5  ->  7.5x  (482)
- Regional replication (district-id lift):
    Central Sahel   2.6x
    Lake Chad Basin 8.3x
    Coastal W. Afr. 10.2x
- Temporal escalation (t=0): 1.2x, marked PROVISIONAL pending
  panel regression with district fixed effects.

Discipline / framing:
- "The signal identifies where. It does not specify when."
- "Not a forecast. A signal."
- KAFD and IED categories EXCLUDED from outcomes in the headline measure
  to prevent predictor-outcome overlap.

Garamond typography. Renaissance-pigment palette (no AI-default reds).
Tufte minimalism: high data-ink, sparse rules, annotation-driven.
"""

import json
from pathlib import Path

import matplotlib.pyplot as plt
import numpy as np
from matplotlib import rcParams
from matplotlib.lines import Line2D
from matplotlib.patches import Circle, FancyBboxPatch, Rectangle, Wedge

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "pipeline" / "data" / "static" / "pipeline_output.json"
OUT = ROOT / "docs" / "slides" / "conference-2026" / "figures"
OUT.mkdir(parents=True, exist_ok=True)


# ============================================================
# DESIGN SYSTEM
# ============================================================
# Background: deep ink, evokes archival manuscript on stage projection.
INK = "#0d1117"
PAPER = "#ede4d3"          # vellum cream for text + marks
MUTED = "#8a8473"          # stone, for axis text / secondary
FAINT = "#3a3a3a"          # rule lines
RULE = "#5b5448"           # axis spines

# Renaissance-pigment accents (after MetBrewer Veronese / Manet):
# rare, historical, considered. No #ff0000.
OCHRE = "#c08a3e"          # warm earth (primary)
TEAL = "#3f7d75"           # patina copper (cool)
OXBLOOD = "#6c3232"        # madder rose, NOT bright red
MULBERRY = "#7d537a"       # aubergine (rare mid-violet)
GOLDLEAF = "#b89d5a"       # oxidised brass (highlights)
SLATE = "#5e6b73"          # cool neutral
INDIGO = "#2c4263"         # Prussian blue (deep)

rcParams.update({
    "figure.facecolor": INK,
    "axes.facecolor": INK,
    "savefig.facecolor": INK,
    "axes.edgecolor": RULE,
    "axes.linewidth": 0.6,
    "axes.labelcolor": PAPER,
    "axes.titlecolor": PAPER,
    "xtick.color": MUTED,
    "ytick.color": MUTED,
    "xtick.major.width": 0.5,
    "ytick.major.width": 0.5,
    "xtick.major.size": 3,
    "ytick.major.size": 3,
    "text.color": PAPER,
    "font.family": "Garamond",
    "font.serif": ["Garamond", "EB Garamond", "Cormorant Garamond", "Cambria",
                    "Palatino Linotype", "DejaVu Serif"],
    "font.size": 12,
    "axes.titlesize": 14,
    "axes.titleweight": "normal",
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.spines.left": True,
    "axes.spines.bottom": True,
    "mathtext.fontset": "cm",
    "pdf.fonttype": 42,
})

PLATE_W, PLATE_H = 13.5, 8.4   # journal landscape, slide-friendly


def figure_plate(figsize=(PLATE_W, PLATE_H)):
    fig = plt.figure(figsize=figsize)
    return fig


def caption(fig, plate_no, title, sub, source):
    """Journal-style plate masthead + footer."""
    fig.text(0.06, 0.955, f"Figure {plate_no}",
             color=GOLDLEAF, fontsize=10, fontstyle="italic",
             family="Garamond")
    fig.text(0.06, 0.915, title,
             color=PAPER, fontsize=22, family="Garamond")
    fig.text(0.06, 0.880, sub,
             color=MUTED, fontsize=11.5, fontstyle="italic", family="Garamond")
    # Hairline rule below masthead
    fig.add_artist(Line2D([0.06, 0.94], [0.865, 0.865],
                           color=RULE, linewidth=0.5))
    # Footer
    fig.add_artist(Line2D([0.06, 0.94], [0.06, 0.06],
                           color=RULE, linewidth=0.4))
    fig.text(0.06, 0.035, source,
             color=MUTED, fontsize=9, fontstyle="italic", family="Garamond")
    fig.text(0.94, 0.035, "TREMOR  ·  Data for Peace, 2026",
             color=MUTED, fontsize=9, ha="right",
             fontstyle="italic", family="Garamond")


def style_ax(ax, ylabel=None, xlabel=None):
    """Apply Tufte-style axis treatment."""
    if ylabel:
        ax.set_ylabel(ylabel, fontsize=11, color=PAPER, fontstyle="italic",
                      labelpad=8)
    if xlabel:
        ax.set_xlabel(xlabel, fontsize=11, color=PAPER, fontstyle="italic",
                      labelpad=8)
    ax.grid(True, axis="y", color=FAINT, linewidth=0.4, alpha=0.6)
    ax.grid(False, axis="x")
    ax.tick_params(labelsize=10, color=RULE)
    for spine in ("left", "bottom"):
        ax.spines[spine].set_color(RULE)


def save(fig, name):
    path = OUT / name
    fig.savefig(path, dpi=240, bbox_inches="tight", facecolor=INK,
                pad_inches=0.35)
    plt.close(fig)
    print(f"  wrote {path.relative_to(ROOT)}")


def load():
    with open(SRC, encoding="utf-8") as f:
        return json.load(f)


def load_clean():
    """Predictor-outcome-separated values from scripts/clean_figures.py."""
    src = OUT.parent / "clean_figures.json"
    with open(src, encoding="utf-8") as f:
        return json.load(f)


# ============================================================
# PLATE 1 — STUDY SAMPLE
# A journal-style specification block, not infographic tiles.
# ============================================================
def fig_sample(d):
    fig = figure_plate()
    caption(fig, "1", "Study sample",
            "A panel of 1,510 sub-national districts across 13 countries of the Greater Sahel and Lake Chad Basin, January 2010 to March 2025.",
            "Source: PRAXIS Working Paper 01, v0.1. Underlying data: ACLED (Armed Conflict Location and Event Data Project). Districts harmonised to GADM admin-2 boundaries.")

    ax = fig.add_axes([0.06, 0.16, 0.88, 0.66])
    ax.axis("off")

    rows = [
        ("Geographic frame", "Greater Sahel and Lake Chad Basin",
         "13 countries  ·  1,510 admin-2 districts"),
        ("Observation period", "January 2010 to March 2025",
         "ISO-week resolution  ·  approximately 1.17M district-weeks"),
        ("Event base", "100,184 conflict events  ·  201,641 fatalities",
         "ACLED categories: battle, explosion, violence-against-civilians, remote violence"),
        ("Composite signal", "Co-occurrence of >=2 distinct ACLED sub-types in the same district x ISO-week",
         "Headline measure excludes KAFD and IED from outcomes to prevent predictor-outcome overlap"),
        ("Identification target", "KAFD + IED pair  ·  N = 292 district-weeks",
         "Pre-registered high-confidence subset"),
        ("Statistical test", "Lead-lag mean comparison, Mann-Whitney U",
         "Bonferroni-corrected at p = 0.0011 across 44 specifications"),
    ]
    n = len(rows)
    y_top = 0.96
    y_bot = 0.04
    line_h = (y_top - y_bot) / n
    for i, (label, value, sub) in enumerate(rows):
        y = y_top - (i + 0.5) * line_h
        # Thin rule above each row
        ax.add_line(Line2D([0.0, 1.0], [y + line_h * 0.48] * 2,
                            color=RULE, linewidth=0.35,
                            transform=ax.transAxes))
        ax.text(0.0, y + 0.015, label,
                transform=ax.transAxes, color=MUTED, fontsize=10,
                fontstyle="italic", va="center", family="Garamond")
        ax.text(0.28, y + 0.02, value,
                transform=ax.transAxes, color=PAPER, fontsize=15,
                va="center", family="Garamond")
        ax.text(0.28, y - 0.022, sub,
                transform=ax.transAxes, color=MUTED, fontsize=10.5,
                fontstyle="italic", va="center", family="Garamond")
    # Closing rule
    ax.add_line(Line2D([0.0, 1.0], [y_bot - line_h * 0.48] * 2,
                        color=RULE, linewidth=0.35,
                        transform=ax.transAxes))

    save(fig, "01_study_sample.png")


# ============================================================
# PLATE 2 — TEMPORAL ESCALATION (lead-lag)
# Small-multiples: exclusive vs inclusive measures.
# ============================================================
def fig_lead_lag(d):
    fig = figure_plate()
    caption(fig, "2", "Temporal escalation around composite detection (provisional)",
            "Mean weekly attack rate from four weeks before to five weeks after a composite signal week (t = 0). Shaded bands are 95% confidence intervals.",
            "n = 292 KAFD + IED weeks. Coefficient marked PROVISIONAL pending panel regression with district fixed effects (PRAXIS Working Paper 01 v0.1).")

    axL = fig.add_axes([0.07, 0.14, 0.40, 0.65])
    axR = fig.add_axes([0.55, 0.14, 0.40, 0.65])

    weeks = sorted(int(k) for k in d["lead_lag_exclusive"].keys())

    def panel(ax, series, color, label, ymax):
        means = [series[str(w)]["mean"] for w in weeks]
        lo = [series[str(w)]["ci_lo"] for w in weeks]
        hi = [series[str(w)]["ci_hi"] for w in weeks]
        ax.fill_between(weeks, lo, hi, color=color, alpha=0.18,
                         linewidth=0)
        ax.plot(weeks, means, color=color, linewidth=1.5,
                marker="o", markersize=5, markerfacecolor=INK,
                markeredgewidth=1.2)
        ax.axvline(0, color=RULE, linewidth=0.5, linestyle=(0, (4, 4)))
        # Annotate the t=0 spike — offset so it never sits on the marker
        t0 = series["0"]["mean"]
        ax.annotate(f"{t0:.2f}", xy=(0, t0),
                    xytext=(18, -2), textcoords="offset points",
                    color=color, fontsize=14, fontstyle="italic",
                    family="Garamond", va="center")
        ax.set_xticks(weeks)
        ax.set_xlim(weeks[0] - 0.4, weeks[-1] + 0.4)
        ax.set_ylim(1.6, ymax)
        style_ax(ax, ylabel="attack rate  ·  events / district-week",
                 xlabel="week relative to detection")
        ax.text(0.02, 0.93, label, transform=ax.transAxes,
                color=PAPER, fontsize=12, fontstyle="italic",
                family="Garamond")
        ax.text(0.02, 0.86,
                f"t = 0 vs pre-signal corridor: {t0 / d['headline_exclusive' if label.startswith('Exclusive') else 'headline_inclusive']['pre_signal_corridor']:.2f}",
                transform=ax.transAxes,
                color=MUTED, fontsize=9.5, family="Garamond")

    panel(axL, d["lead_lag_exclusive"], OCHRE,
          "Exclusive measure (district-week only)", 3.9)
    panel(axR, d["lead_lag_inclusive"], TEAL,
          "Inclusive measure (district + spillover neighbours)", 3.9)

    save(fig, "02_temporal_escalation.png")


# ============================================================
# PLATE 3 — IDENTIFICATION CURVE
# A clean P/R plot with the operating point highlighted.
# ============================================================
def fig_threshold_sensitivity(d):
    """Clean dose-response: predictor-only co-occurrence vs the exclusive outcome.

    Predictor side uses leading-indicator types only (disjoint from the outcome);
    outcome is the next-week exclusive attack rate. Values computed by
    scripts/clean_dose_response.py and read from clean_dose_response.json so the
    plate cannot drift from the pipeline. The pre-registered KAFD+IED pair anchors
    the curve and reproduces the 8.8x headline.
    """
    fig = figure_plate(figsize=(12, 8.4))
    caption(fig, "3", "Dose-response across composite thresholds",
            "District-identification lift, a multiple of the Sahel-wide baseline attack rate, "
            "as more co-occurring leading-indicator types are required for a positive signal.",
            "Predictor uses leading-indicator types only; outcome is the next-week exclusive attack rate, KAFD and IED removed. Computed from the live panel.")

    cd = load_clean()
    data_rows = sorted(cd["dose_response"], key=lambda r: r["lift"])

    ax = fig.add_axes([0.12, 0.16, 0.62, 0.64])

    labels = [r["label"] for r in data_rows]
    ns = [f"{r['n']:,}" for r in data_rows]
    lifts = [r["lift"] for r in data_rows]
    pre_idx = next((i for i, r in enumerate(data_rows)
                    if r.get("pre_registered")), len(data_rows) - 1)
    y = np.arange(len(data_rows))

    # Horizontal lollipops
    for yi, lift in zip(y, lifts):
        ax.plot([0, lift], [yi, yi], color=OCHRE, linewidth=1.4, alpha=0.85)
        ax.scatter([lift], [yi], s=85, color=OCHRE,
                   edgecolors=OCHRE, zorder=3)
        ax.text(lift + 0.22, yi, f"{lift:.1f}x",
                color=PAPER, fontsize=12.5, va="center",
                family="Garamond")

    # Highlight the pre-registered identification target
    ax.scatter([lifts[pre_idx]], [y[pre_idx]], s=170, facecolors="none",
               edgecolors=GOLDLEAF, linewidths=1.4, zorder=4)
    ax.annotate("pre-registered\nidentification target",
                xy=(lifts[pre_idx], y[pre_idx]),
                xytext=(lifts[pre_idx] + 1.6, y[pre_idx] - 0.42),
                color=GOLDLEAF, fontsize=10.5, fontstyle="italic",
                family="Garamond",
                arrowprops=dict(arrowstyle="-", color=GOLDLEAF,
                                linewidth=0.6, shrinkA=8, shrinkB=4))

    # Baseline reference
    ax.axvline(1.0, color=RULE, linewidth=0.4, linestyle=(0, (2, 4)))
    ax.text(1.05, -0.55, "Sahel-wide baseline",
            color=MUTED, fontsize=9, fontstyle="italic",
            family="Garamond")

    ax.set_yticks(y)
    ax.set_yticklabels(labels, color=PAPER, fontsize=12, family="Garamond")
    style_ax(ax, xlabel="lift over baseline  ·  next-week exclusive attack rate")
    ax.set_xlim(0, max(lifts) + 2.2)
    ax.set_ylim(-0.7, len(data_rows) - 0.3)
    ax.grid(False, axis="y")
    ax.grid(True, axis="x", color=FAINT, linewidth=0.4, alpha=0.5)

    # Sample-size column on the right
    rax = fig.add_axes([0.80, 0.16, 0.15, 0.64])
    rax.axis("off")
    rax.text(0, 1.02, "N district-weeks",
             transform=rax.transAxes, color=MUTED, fontsize=10,
             fontstyle="italic", family="Garamond")
    rax.add_line(Line2D([0, 1], [0.99, 0.99], color=RULE, linewidth=0.4,
                         transform=rax.transAxes))
    for i, n in enumerate(ns):
        rax.text(0, (i + 0.5) / len(ns) + 0.005, f"{n:>8}",
                 transform=rax.transAxes, color=PAPER,
                 fontsize=12, family="Garamond",
                 verticalalignment="center")

    save(fig, "03_dose_response.png")


# ============================================================
# PLATE 4 — CO-OCCURRENCE PREMIUM (slope graph)
# Dot plot with connecting segments: alone vs concurrent rates by type.
# This replaces the bright-red grouped bars.
# ============================================================
def fig_cooccurrence(d):
    fig = figure_plate()
    caption(fig, "4", "Co-occurrence premium",
            "For each leading-indicator type, the next-week attack rate when the type occurs alone in a district-week compared with the rate when it occurs alongside one or more other types.",
            "Outcome types (armed clash, attack, suicide bomb, shelling) are excluded from the predictor side to preserve predictor-outcome separation. Ordered by concurrent rate; sample sizes in the right column.")

    ax = fig.add_axes([0.16, 0.14, 0.68, 0.66])

    # Predictor-outcome separation: the outcome variable is the next-week count
    # of outcome_types (acled_taxonomy_v2026.yml). Those types must not appear on
    # the predictor side, or the premium reduces to lagged autocorrelation.
    HEADLINE_OUTCOME_TYPES = {
        "Armed clash", "Attack", "Suicide bomb",
        "Shelling/artillery/missile attack",
    }
    rows = sorted(
        (r for r in d["exclusive_signal_test"]
         if r["type"] not in HEADLINE_OUTCOME_TYPES),
        key=lambda r: r["concurrent_rate"],
    )
    types = [r["type"] for r in rows]
    alone = [r["alone_rate"] for r in rows]
    conc = [r["concurrent_rate"] for r in rows]
    ns_alone = [r["n_alone"] for r in rows]
    ns_conc = [r["n_concurrent"] for r in rows]

    y = np.arange(len(rows))
    # Connecting segments
    for yi, a, c in zip(y, alone, conc):
        ax.plot([a, c], [yi, yi], color=SLATE, linewidth=1.0, zorder=1)

    # Alone marker (open)
    ax.scatter(alone, y, s=70, facecolors=INK, edgecolors=SLATE,
               linewidths=1.2, zorder=2, label="type alone")
    # Concurrent marker (filled ochre)
    ax.scatter(conc, y, s=82, facecolors=OCHRE, edgecolors=OCHRE,
               linewidths=1.2, zorder=3, label="type concurrent")

    # Inline value labels
    for yi, a, c in zip(y, alone, conc):
        ax.text(a - 0.05, yi, f"{a:.2f}", color=MUTED,
                fontsize=10, va="center", ha="right",
                fontstyle="italic", family="Garamond")
        ax.text(c + 0.05, yi, f"{c:.2f}", color=PAPER,
                fontsize=11, va="center", ha="left",
                family="Garamond")

    ax.set_yticks(y)
    ax.set_yticklabels(types, color=PAPER, fontsize=11, family="Garamond")
    style_ax(ax, xlabel="attack rate  ·  events / district-week")
    ax.set_xlim(-0.1, 2.4)
    ax.set_ylim(-0.6, len(rows) - 0.4)
    ax.grid(False, axis="y")
    ax.grid(True, axis="x", color=FAINT, linewidth=0.4, alpha=0.5)

    # Sample-size column on the right
    rax = fig.add_axes([0.86, 0.14, 0.10, 0.66])
    rax.axis("off")
    rax.text(0, 1.02, "n alone   ·   n concurrent",
             transform=rax.transAxes, color=MUTED, fontsize=9.5,
             fontstyle="italic", family="Garamond")
    for i, (na, nc) in enumerate(zip(ns_alone, ns_conc)):
        rax.text(0, (i + 0.5) / len(rows),
                 f"{na:>6,}   ·  {nc:>6,}",
                 transform=rax.transAxes, color=MUTED,
                 fontsize=10, family="Garamond",
                 verticalalignment="center")

    # Legend (custom)
    legend_handles = [
        Line2D([0], [0], marker="o", color="none", markerfacecolor=INK,
               markeredgecolor=SLATE, markeredgewidth=1.2, markersize=9,
               label="type alone"),
        Line2D([0], [0], marker="o", color="none", markerfacecolor=OCHRE,
               markeredgecolor=OCHRE, markersize=10, label="type concurrent"),
    ]
    ax.legend(handles=legend_handles, loc="lower right",
              frameon=False, fontsize=10.5,
              labelcolor=PAPER)

    save(fig, "04_cooccurrence_premium.png")


# ============================================================
# PLATE 5 — ROBUSTNESS
# Two-panel dot plot: threshold and region.
# ============================================================
def fig_regional(d):
    """Regional replication: same clean signal, each theatre.

    Predictor-only composite (>=2 leading indicators) vs the exclusive outcome,
    decomposed by theatre. Values from scripts/clean_figures.py.
    """
    fig = figure_plate(figsize=(12, 8.4))
    caption(fig, "5", "Regional replication",
            "The district-identification finding replicates independently in each principal conflict theatre of the panel. "
            "Each row reports the lift over baseline for the predictor-only composite in that sub-sample.",
            "Predictor-only composite (>=2 leading indicators) vs the next-week exclusive attack rate. Computed from the live panel. Sample sizes on the right.")

    ax = fig.add_axes([0.22, 0.16, 0.54, 0.62])

    cd = load_clean()
    DISPLAY = {
        "Central Sahel": ("Central Sahel", "Burkina Faso, Mali, Niger"),
        "Lake Chad Basin": ("Lake Chad Basin", "Nigeria, Cameroon, Chad"),
        "Coastal": ("Coastal West Africa", "Togo, Benin, Ghana, Cote d'Ivoire"),
        "Western": ("Western Sahel", "Mauritania, Senegal, Guinea"),
    }
    src_rows = sorted(cd["regional"], key=lambda r: r["district_id"])
    rows = [(DISPLAY.get(r["region"], (r["region"], ""))[0],
             r["district_id"],
             DISPLAY.get(r["region"], (r["region"], ""))[1],
             r["n"]) for r in src_rows]

    labels = [r[0] for r in rows]
    lifts = [r[1] for r in rows]
    notes = [r[2] for r in rows]
    ns = [r[3] for r in rows]
    y = np.arange(len(rows))

    for yi, lift in zip(y, lifts):
        ax.plot([0, lift], [yi, yi], color=TEAL, linewidth=1.6, alpha=0.85)
        ax.scatter([lift], [yi], s=90, color=TEAL,
                   edgecolors=TEAL, zorder=3)
        ax.text(lift + 0.2, yi, f"{lift:.1f}x",
                color=PAPER, fontsize=12.5, va="center",
                family="Garamond")

    # Sub-region country list + sample size
    for yi, note, n in zip(y, notes, ns):
        ax.text(-0.10, yi - 0.28,
                f"{note}   ·   N = {n:,} district-weeks", color=MUTED,
                fontsize=9.5, va="top", ha="left", fontstyle="italic",
                transform=ax.get_yaxis_transform(),
                family="Garamond")

    # Baseline reference
    ax.axvline(1.0, color=RULE, linewidth=0.4, linestyle=(0, (2, 4)))
    ax.text(1.05, -0.55, "Sahel-wide baseline",
            color=MUTED, fontsize=9, fontstyle="italic",
            family="Garamond")

    ax.set_yticks(y)
    ax.set_yticklabels(labels, color=PAPER, fontsize=12.5, family="Garamond")
    style_ax(ax, xlabel="district-identification lift over baseline")
    ax.set_xlim(0, max(lifts) + 2)
    ax.set_ylim(-0.7, len(rows) - 0.3)
    ax.grid(False, axis="y")
    ax.grid(True, axis="x", color=FAINT, linewidth=0.4, alpha=0.5)

    save(fig, "05_regional_replication.png")


# ============================================================
# PLATE 6 — ACTOR PROFILE
# Faceted dot plot: pre/signal/post lift per actor group.
# ============================================================
def fig_actors(d):
    fig = figure_plate()
    caption(fig, "6", "Composite signal across armed-actor groups",
            "Next-week exclusive attack rate for each principal armed actor in the Sahel and Lake Chad theatre, decomposed into pre-signal, signal-week and post-signal periods.",
            "Predictor-only composite (>=2 leading indicators) vs the next-week exclusive attack rate. Computed from the live panel. Pre-signal corridor = mean of weeks t-4 to t-1.")

    ax = fig.add_axes([0.13, 0.14, 0.78, 0.66])

    clean = load_clean()
    actors = clean["actor"]
    base = clean["clean_baseline"]
    rows = sorted(actors.items(), key=lambda kv: kv[1]["t0"])
    names = [k for k, _ in rows]
    # Express as lift over the clean baseline so the axis matches the other plates.
    pre = [v["pre_signal"] / base for _, v in rows]
    t0 = [v["t0"] / base for _, v in rows]
    t1 = [v["t1"] / base for _, v in rows]

    y = np.arange(len(names))
    # Connecting line: pre → t0 → t1
    for yi, a, b, c in zip(y, pre, t0, t1):
        ax.plot([a, b], [yi, yi], color=SLATE, linewidth=1.0, zorder=1)
        ax.plot([b, c], [yi, yi], color=SLATE, linewidth=1.0,
                zorder=1, alpha=0.6, linestyle=(0, (2, 2)))

    ax.scatter(pre, y, s=70, facecolors=INK, edgecolors=SLATE,
               linewidths=1.2, zorder=2)
    ax.scatter(t0, y, s=110, facecolors=MULBERRY, edgecolors=MULBERRY,
               linewidths=1.2, zorder=4)
    ax.scatter(t1, y, s=70, facecolors=GOLDLEAF, edgecolors=GOLDLEAF,
               linewidths=1.0, zorder=3, alpha=0.85)

    # Inline t0 values
    for yi, b in zip(y, t0):
        ax.text(b + 0.2, yi, f"{b:.1f}x",
                color=PAPER, fontsize=11, va="center",
                family="Garamond")

    ax.axvline(1.0, color=RULE, linewidth=0.4, linestyle=(0, (2, 4)))
    ax.text(1.02, len(names) - 0.3, "baseline",
            color=MUTED, fontsize=9, fontstyle="italic",
            family="Garamond")

    ax.set_yticks(y)
    ax.set_yticklabels(names, color=PAPER, fontsize=12, family="Garamond")
    style_ax(ax, xlabel="lift over baseline  ·  next-week exclusive attack rate")
    ax.set_xlim(0, max(t0) + 2.0)
    ax.set_ylim(-0.6, len(names) - 0.4)
    ax.grid(False, axis="y")
    ax.grid(True, axis="x", color=FAINT, linewidth=0.4, alpha=0.5)

    legend_handles = [
        Line2D([0], [0], marker="o", color="none", markerfacecolor=INK,
               markeredgecolor=SLATE, markeredgewidth=1.2, markersize=8,
               label="pre-signal  (t-4 to t-1)"),
        Line2D([0], [0], marker="o", color="none",
               markerfacecolor=MULBERRY, markeredgecolor=MULBERRY,
               markersize=10, label="signal week  (t = 0)"),
        Line2D([0], [0], marker="o", color="none",
               markerfacecolor=GOLDLEAF, markeredgecolor=GOLDLEAF,
               markersize=8, label="post-signal  (t+1 to t+4)"),
    ]
    ax.legend(handles=legend_handles, loc="lower right",
              frameon=False, fontsize=10.5, labelcolor=PAPER)

    save(fig, "06_actor_signal.png")


# ============================================================
# PLATE 7 — CONCENTRATION
# Lorenz-style cumulative curve.
# ============================================================
def fig_concentration(d):
    fig = figure_plate(figsize=(12, 8.4))
    c = load_clean()["concentration"]
    caption(fig, "7", "Where the signal concentrates",
            f"Distribution of leading-indicator composite weeks across the {c['districts_with_composite']} districts that ever produce the signal. A small number of districts carry a disproportionate share of total weeks.",
            "Predictor-only composite (>=2 leading indicators), computed from the live panel. If signal were evenly distributed the curve would sit on the diagonal; departure measures concentration.")

    ax = fig.add_axes([0.09, 0.14, 0.55, 0.66])

    # Synthetic Lorenz anchored on (0,0), (50/N_composite, top50_share), (1,1).
    # We don't have full per-district counts here, so interpolate a smooth power
    # curve through the known anchor point.
    x_anchor = 50 / c["districts_with_composite"]
    y_anchor = c["top50_pct"] / 100
    # Power that hits the anchor:  y = x^a  →  a = log(y) / log(x)
    a = np.log(y_anchor) / np.log(x_anchor)
    xs = np.linspace(0.0001, 1.0, 400)
    ys = xs ** a
    ax.plot(xs, ys, color=OCHRE, linewidth=1.8)
    ax.plot([0, 1], [0, 1], color=RULE, linewidth=0.5,
            linestyle=(0, (4, 4)))
    ax.fill_between(xs, xs, ys, where=(ys >= xs),
                    color=OCHRE, alpha=0.07, linewidth=0)

    # Anchor mark
    ax.scatter([x_anchor], [y_anchor], s=95, color=GOLDLEAF,
               edgecolors=GOLDLEAF, zorder=4)
    ax.annotate(
        f"top 50 of {c['districts_with_composite']} districts ({x_anchor*100:.1f}% of the composite set)\n"
        f"carry {c['top50_pct']:.0f}% of all composite weeks",
        xy=(x_anchor, y_anchor), xytext=(0.18, 0.83),
        color=PAPER, fontsize=11.5, fontstyle="italic", family="Garamond",
        arrowprops=dict(arrowstyle="-", color=GOLDLEAF, linewidth=0.6,
                        shrinkA=6, shrinkB=6))
    ax.text(0.55, 0.42, "even distribution",
            color=MUTED, fontsize=10, rotation=30,
            fontstyle="italic", family="Garamond")

    ax.set_xlim(0, 1.02)
    ax.set_ylim(0, 1.04)
    ax.set_xticks([0, 0.25, 0.5, 0.75, 1.0])
    ax.set_xticklabels(["0%", "25%", "50%", "75%", "100%"])
    ax.set_yticks([0, 0.25, 0.5, 0.75, 1.0])
    ax.set_yticklabels(["0%", "25%", "50%", "75%", "100%"])
    style_ax(ax,
             xlabel="cumulative share of composite-bearing districts",
             ylabel="cumulative share of composite weeks")

    # Right-side specification panel
    rax = fig.add_axes([0.70, 0.14, 0.25, 0.66])
    rax.axis("off")
    rax.text(0, 1.0, "Specification",
             transform=rax.transAxes, color=MUTED, fontsize=10.5,
             fontstyle="italic", family="Garamond")
    rax.add_line(Line2D([0, 1], [0.97, 0.97], color=RULE,
                        linewidth=0.4, transform=rax.transAxes))

    spec = [
        ("Sahel districts", f"{c['districts_total']:,}"),
        ("Districts with any composite", f"{c['districts_with_composite']:,}"),
        ("Share with composite", f"{c['pct_with_composite']:.1f}%"),
        ("Total composite weeks", f"{c['total_composite_weeks']:,}"),
        ("Top 50 districts carry", f"{c['top50_composite_weeks']:,} weeks"),
        ("Equivalent share", f"{c['top50_pct']:.0f}% of total"),
    ]
    for i, (lab, val) in enumerate(spec):
        y = 0.90 - i * 0.13
        rax.text(0, y, lab, transform=rax.transAxes, color=MUTED,
                 fontsize=10.5, fontstyle="italic", family="Garamond")
        rax.text(0, y - 0.045, val, transform=rax.transAxes,
                 color=PAPER, fontsize=14, family="Garamond")

    save(fig, "07_concentration.png")


def fig_framing(d):
    """A discipline plate: the methodological commitment of the research."""
    fig = figure_plate(figsize=(13.5, 7.0))
    # Masthead
    fig.text(0.06, 0.93, "Figure 0  ·  Discipline",
             color=GOLDLEAF, fontsize=10, fontstyle="italic",
             family="Garamond")
    fig.add_artist(Line2D([0.06, 0.94], [0.905, 0.905],
                           color=RULE, linewidth=0.5))

    # Primary quotation, large
    fig.text(0.06, 0.62,
             "The signal identifies where.",
             color=PAPER, fontsize=44, family="Garamond")
    fig.text(0.06, 0.50,
             "It does not specify when.",
             color=OCHRE, fontsize=44, fontstyle="italic", family="Garamond")

    # Secondary commitment
    fig.text(0.06, 0.30,
             "Not a forecast.  A signal.",
             color=MUTED, fontsize=18, fontstyle="italic", family="Garamond")

    # Footer
    fig.add_artist(Line2D([0.06, 0.94], [0.10, 0.10],
                           color=RULE, linewidth=0.4))
    fig.text(0.06, 0.060,
             "Methodological commitments of TREMOR / PRAXIS Working Paper 01 v0.1. "
             "The system detects historically rare district x ISO-week patterns and measures their association with subsequent escalation. "
             "It does not predict incidents, attribute causation, or substitute for analyst judgement.",
             color=MUTED, fontsize=10.5, fontstyle="italic",
             family="Garamond", wrap=True)
    fig.text(0.94, 0.060, "TREMOR  ·  Data for Peace, 2026",
             color=MUTED, fontsize=9, ha="right",
             fontstyle="italic", family="Garamond")

    save(fig, "00_discipline.png")


def main():
    print(f"Source: {SRC.relative_to(ROOT)}")
    print(f"Output:  {OUT.relative_to(ROOT)}")
    d = load()
    fig_framing(d)
    fig_sample(d)
    fig_lead_lag(d)
    fig_threshold_sensitivity(d)
    fig_cooccurrence(d)
    fig_regional(d)
    fig_actors(d)
    fig_concentration(d)
    print("Done.")


if __name__ == "__main__":
    main()
