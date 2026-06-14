# TREMOR conference plates  ·  Data for Peace, 2026

A 10-minute talk. No live demo. Snapshot-based.

All paths relative to `docs/slides/conference-2026/`.

## Provenance

Research figures are aligned with **PRAXIS Working Paper 01, v0.1**, as published at:

- <https://www.emmanuelneneodjidja.org/praxis/research/>
- <https://www.emmanuelneneodjidja.org/praxis/ews/>

Canonical headline values used throughout:

| Metric | Value | Source |
|---|---|---|
| Panel | 1,510 sub-national districts, 13 countries | Working Paper 01, Section 2 |
| Period | January 2010 to March 2025 | ditto |
| Events | 100,184 ACLED events  ·  201,641 fatalities | ditto |
| Composite weeks (n>=2) | 13,984 | Table 1 |
| Pre-registered target | KAFD + IED pair, N = 292, p<0.001 | Table 1 |
| District-id headline | 8.8x baseline | Table 1 |
| Dose-response (clean, predictor-only) | n>=1 3.4x · n>=2 8.2x · KAFD+IED 8.8x (pre-registered ceiling) | scripts/clean_figures.py (live panel) |
| Regional replication (clean, predictor-only) | Lake Chad 11.5x · Coastal 9.5x (N=30, thin) · Central Sahel 4.6x | scripts/clean_figures.py (live panel) |
| Concentration (clean, predictor-only) | 160 signal districts; top 50 carry 85% of 1,531 signal weeks | scripts/clean_figures.py (live panel) |
| Temporal coefficient | 1.2x (PROVISIONAL, pending panel regression w/ district FE) | Section 3 |
| Statistical test | Lead-lag mean comparison, Mann-Whitney U | Methods |
| Family-wise correction | Bonferroni at p = 0.0011 across 44 specifications | Methods |

Two methodological commitments are quoted verbatim:

> *The signal identifies where. It does not specify when.*

> *Not a forecast. A signal.*

## Visual system

- **Typography**: Garamond throughout (titles roman, captions italic).
- **Ground**: deep ink `#0d1117`. Text in vellum cream `#ede4d3`, secondary in stone `#8a8473`.
- **Palette** (Renaissance pigments, after MetBrewer *Veronese* / *Manet*):
  - Ochre `#c08a3e` (primary; district-identification track)
  - Patina teal `#3f7d75` (cool; temporal track, regional track)
  - Aubergine / mulberry `#7d537a` (signal-week marker)
  - Oxidised goldleaf `#b89d5a` (highlights, pre-registered target, footers)
  - Madder oxblood `#6c3232` (sparing)
  - Slate `#5e6b73`, Prussian indigo `#2c4263`
  - Deliberately *not* the default matplotlib reds / blues.
- **Composition**: Tufte minimalism. Hairline rules, no chart-junk, annotation-driven, italic source line on every plate. Plates carry "Figure N" + stage-right credit "TREMOR  ·  Data for Peace, 2026".

Dashboard screenshots use the as-shipped tactical dark interface; they sit visually adjacent to the plates rather than clashing.

## Talk arc

0. **Discipline** — methodological commitment (plate 0)
1. **Why** — research foundation (plates 1 to 7)
2. **What** — system architecture (plate 8)
3. **How it surfaces signal** — alerting system (dashboard screenshots)
4. **How operators act** — decision layer (dashboard screenshots)
5. **Close** — governance, roadmap

## Asset inventory

### Section 0. Discipline

| File | Slide use | What it shows |
|------|-----------|---------------|
| `figures/00_discipline.png` | Opening discipline plate | The two-line commitment in large Garamond: *The signal identifies where.* / *It does not specify when.* (ochre italic). Footer notes the system does not predict incidents, attribute causation, or substitute for analyst judgement. |

### Section 1. Research foundation

| File | Slide use | What it shows |
|------|-----------|---------------|
| `figures/01_study_sample.png` | Study specification | Nature-methods-style block: geographic frame, observation period, event base + fatalities, composite signal (with predictor-outcome exclusion note), identification target (KAFD + IED), statistical test (Mann-Whitney U + Bonferroni). |
| `figures/02_temporal_escalation.png` | Core finding 1 (provisional) | Lead-lag small multiples (t = -4 to +5). Exclusive (ochre) vs inclusive (teal). 95% CI bands. **Caption flagged "provisional" per PRAXIS Working Paper 01 framing.** |
| `figures/03_dose_response.png` | Core finding 2 | Clean dose-response with predictor-outcome separation: predictor uses leading-indicator types only, outcome is the next-week exclusive attack rate. n>=1 (3.4x), n>=2 (8.2x) rising to the KAFD+IED pair (8.8x, N=292) ringed in goldleaf as the pre-registered ceiling. No unregistered threshold shown above the registered target. Computed from the live panel. |
| `figures/04_cooccurrence_premium.png` | Core finding 3 | Dumbbell plot per leading-indicator type (abduction, IED, looting): rate when alone (open) vs rate concurrent (ochre filled). Outcome types (armed clash, attack, suicide bomb) excluded from the predictor side for predictor-outcome separation. Sample sizes on right. |
| `figures/06_actor_signal.png` | Cross-actor signal | Three-marker dot plot per principal armed-actor group, lift over baseline: open (pre-signal), mulberry (signal week), goldleaf (post-signal). Clean predictor-only composite vs exclusive outcome. BH 16.2x, AMBA 13.0x, MULTI 9.4x, ISWAP 7.9x, ISSP 5.4x, COMM 4.8x, JNIM 4.8x at signal week. |
| `figures/07_concentration.png` | Where to focus | Lorenz curve of the leading-indicator signal-week distribution across 160 signal-bearing districts. Top 50 carry 85% of 1,531 signal weeks. Clean predictor-only composite. Specification sidebar. |
| `figures/05_regional_replication.png` | Robustness | Clean predictor-only replication across theatres: Lake Chad Basin 11.5x, Coastal West Africa 9.5x (N=30, directional), Central Sahel 4.6x. Country list and N under each. |

### Section 2. System architecture

| File | Slide use | What it shows |
|------|-----------|---------------|
| `diagrams/architecture.png` | Architecture slide | Three-layer plate. Roman-numeral layer labels (I DETECT ochre, II ALERT teal, III RESPOND mulberry). Twelve component cards. Vertical hand-offs labelled. Design-principles rail in goldleaf. |

### Section 3. Alerting system

| File | Slide use | What it shows |
|------|-----------|---------------|
| `screenshots/00_system_hero.png` | Hero shot | Full operator cockpit at 1920x1080. |
| `screenshots/10_alert_list.png` | Alert list closeup | Severity-coded list. |
| `screenshots/11_alert_card_critical.png` | Single card detail | Soum critical card: 5 types, 0.87 novelty, +2 spillover, CONDITION RED. |

### Section 4. Decision layer (four-step dossier)

| File | Slide use | What it shows |
|------|-----------|---------------|
| `screenshots/20_dossier_full.png` | Dossier overview | Right-panel dossier (Steps 1-2 visible). |
| `screenshots/22_step1_situation.png` | Step 1 | Co-occurring types (4), baseline multiplier 3.1x, probability 0.9%, surprise 0.72, spillover Douentza W=0.15. |
| `screenshots/23_step2_assessment.png` | Step 2 | CONDITION RED, track record 5/8 (63%) on past High alerts. |
| `screenshots/24_step3_context.png` | Step 3 | Programme Exposure: 5,600 beneficiaries at risk (Save the Children Education). |
| `screenshots/21_step4_escalate_form.png` | Step 4 (start) | Two-tab control, empty escalation form, recipient list. |
| `screenshots/25_step4_escalate_filled.png` | Step 4 (filled) | Reason filled, URGENT priority, submit enabled. |
| `screenshots/26_step4_confirm_dialog.png` | Step 4 confirm | Defensive confirm dialog. |
| `screenshots/27_escalation_summary.png` | Step 4 after | EscalationSummary: ESCALATED + URGENT, reason, timestamp, channels fired. |
| `screenshots/12_alert_list_escalated.png` | Two-tier proof | Alert list reordered after escalation: Bandiagara at top with amber ESCALATED dot. |
| `screenshots/01_system_hero_postescalation.png` | After hero | Full cockpit in post-escalation state. |

## Notes for slide assembly

- **Demo data caveat**: alerts in screenshots are dated 31 March 2026 and show EXPIRED. Frame as "what TREMOR captures, not current ground truth." Crop the badge if needed.
- **Em dashes**: a few legacy em dashes remain in Step 1 / Step 2 dashboard copy. If those zooms are used at scale, fix via PR before the talk (one-line copy change).
- **Discipline plate** is intended as a hinge slide: either opens the talk, or sits between the system architecture and the dashboard demo, to recalibrate audience expectations of what an "early warning system" can claim.
- **What is intentionally NOT in this set**:
  - Live SMS / ntfy / email captures (no live demo planned).
  - Validation report data (no quarterly run against live DB yet).
  - FR localisation screenshots.

## Regeneration

- Research plates (figures 0 to 7): `python scripts/slides_figures.py`
- Architecture plate (figure 8): `python scripts/slides_architecture.py`
- Dashboard screenshots: rerun via Playwright against `localhost:5173` in demo mode (`npm run dev` in `dashboard/`).

Both Python scripts share the same design system and canonical PRAXIS values. Updating one without the other risks visual or factual drift.
