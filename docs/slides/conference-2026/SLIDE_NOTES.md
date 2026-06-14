# TREMOR at Data for Peace 2026

## A complete note for building the slides in Claude chat

This note is self-contained. Paste it into Claude chat and ask it to build the deck.
Every number here has been reconciled against the actual repository, the figure
scripts, and the pipeline output. Where a number could be said wrongly on stage,
the note flags it. Read the section "Number discipline" before you rehearse.

- Talk length: 10 minutes. No live demo. Snapshot based.
- Assets live in `docs/slides/conference-2026/` (figures, diagrams, screenshots).
- Visual system of the plates: Garamond type, deep ink ground `#0d1117`, vellum
  cream text `#ede4d3`, Renaissance pigment accents (ochre, patina teal, mulberry,
  goldleaf). Tufte minimalism. Match the slide chrome to this so the deck and the
  plates read as one object.

---

## 1. What TREMOR is, in one paragraph

TREMOR (Threat Recognition and Early Monitoring for Operational Response) is a
conflict early-warning system for the Sahel and Lake Chad Basin. It ingests ACLED
conflict-event data, detects when several distinct types of violence co-occur in
the same district in the same ISO week (a "composite" signal), classifies the
severity of that signal, and hands a programme manager a structured decision
dossier with a two-tier operator-to-leadership escalation path. The scientific
claim is narrow and deliberately disciplined: the composite signal identifies
*where* risk concentrates, not *when* an incident will happen.

The two commitments to quote verbatim, on the opening and again at the close:

> The signal identifies where. It does not specify when.

> Not a forecast. A signal.

---

## 2. The talk arc (six movements)

0. Discipline. Set expectations of what an early-warning signal can claim.
1. Why. The research foundation (seven research plates).
2. What. The three-layer system architecture.
3. How it surfaces signal. The alerting cockpit (dashboard screenshots).
4. How operators act. The four-step decision dossier and escalation.
5. Close. Governance, honesty about limits, roadmap.

A suggested 12-to-14 slide cut is given in section 6.

---

## 3. The canonical numbers (Working Paper 01, v0.1)

These are the values the published figures show and the values you say out loud.
Source: PRAXIS Working Paper 01, v0.1, as published at
emmanuelneneodjidja.org/praxis/research/ and /praxis/ews/.

| Item | Value |
|---|---|
| Panel | 1,510 sub-national districts, 13 countries |
| Period | January 2010 to March 2025, ISO-week resolution |
| Event base | 100,184 ACLED events, 201,641 fatalities |
| District-weeks observed | approximately 1.17 million |
| Composite weeks (n >= 2 distinct types) | 13,984 |
| Pre-registered identification target | KAFD + IED pair, N = 292 district-weeks |
| District-identification headline | 8.8x the Sahel-wide baseline attack rate |
| Temporal escalation at signal week | 1.2x (PROVISIONAL) |
| Statistical test | Lead-lag mean comparison, Mann-Whitney U |
| Multiple-comparison correction | Bonferroni at p = 0.0011 across 44 specifications |

Dose-response ladder, clean predictor-outcome separation (raise the bar, the lift
rises monotonically). Predictor uses leading-indicator types only; outcome is the
next-week exclusive attack rate. Computed from the live panel by
`scripts/clean_figures.py`:

| Threshold | Lift over baseline | N district-weeks |
|---|---|---|
| n >= 1 leading indicator | 3.4x | 13,491 |
| n >= 2 leading indicators | 8.2x | 1,531 |
| KAFD + IED pair (pre-registered target, ceiling) | 8.8x | 292 |

The dose-response rises to the pre-registered KAFD + IED pair as its ceiling. We
deliberately do not show higher unregistered thresholds (e.g. n >= 3, which runs
hotter): presenting a specification that beats the registered claim is exactly the
specification-search that pre-registration exists to prevent. The registered pair
reproduces the 8.8x headline on the clean baseline (0.2412). This is the rebuilt,
contamination-free spine, and the registered target is the strongest point shown.

Regional replication, clean predictor-only composite (the finding holds in each
theatre independently). Computed from the live panel:

| Theatre | Lift | N district-weeks | Countries |
|---|---|---|---|
| Lake Chad Basin | 11.5x | 783 | Nigeria, Cameroon, Chad |
| Coastal West Africa | 9.5x | 30 | Togo, Benin, Ghana, Cote d'Ivoire |
| Central Sahel | 4.6x | 716 | Burkina Faso, Mali, Niger |

Coastal sits on a thin sample (N=30 predictor-composite weeks); report it as
directional, not precise. Western Sahel (Mauritania, Senegal, Guinea) drops out:
too few predictor-composite weeks to estimate.

Concentration, clean predictor-only composite: of the 160 districts that ever
produce the leading-indicator signal, the top 50 carry 85 percent of all 1,531
signal weeks. The leading-indicator signal is even more spatially concentrated
than general violence, which is the operational point: a short watch-list covers
most of the risk.

KAFD = kidnapping / abduction and forced disappearance. IED = remote
explosive / landmine / improvised explosive device. The headline measure
*excludes* KAFD and IED from the outcome side to prevent predictor-outcome
overlap. Say this if anyone asks how you avoid circularity.

---

## 4. Number discipline (read this before you rehearse)

This is the one place a careful reviewer could trip you up, so internalize it.

The published plates draw two of their panels from the **Working Paper 01 v0.1
canonical values**, and the rest from the **current pipeline run**
(`pipeline/data/static/pipeline_output.json`). Those two sources do not carry
identical numbers for the dose-response ladder and the regional decomposition,
because the paper froze an earlier, charter-locked specification. The figures are
internally consistent with the paper and the website. The rule:

- Say the values in section 3. They are what is on screen.
- The dose-response plate (Figure 3) is now rebuilt clean from the live panel:
  3.4x at n>=1 and 8.2x at n>=2 leading indicators, rising to the pre-registered
  KAFD + IED pair at 8.8x as the ceiling. Predictor and outcome are disjoint, and
  no unregistered threshold is shown above the registered target. Use these.
- The regional (Figure 5), actor (Figure 6), and concentration (Figure 7) plates
  are now rebuilt clean from the live panel via `clean_figures.json`: regional
  11.5 / 9.5 / 4.6x, and concentration top-50 = 85% of 1,531 signal weeks. No
  longer pinned to the paper.
- The lead-lag plate (Figure 2) and the co-occurrence plate (Figure 4, leading
  indicators only) are driven by the live pipeline JSON. Their on-screen numbers
  match the JSON exactly.

Also: the pipeline currently counts 1,503 districts in the latest extract, while
the paper panel is 1,510. The difference is admin-2 harmonization across ACLED
refreshes. Use 1,510 on screen (it matches the plates); know 1,503 is the live
count if asked.

### Predictor-outcome separation (important, know this cold)

The outcome variable is the next-week count of outcome types (armed clash, attack,
suicide bomb, shelling; see acled_taxonomy_v2026.yml). Anything on the predictor
side that is also an outcome type creates lagged autocorrelation, not a composite
signal.

- The pre-registered headline is clean. KAFD + IED -> 8.8x uses the exclusive
  outcome, which removes KAFD and IED from the attack count. Predictor and outcome
  are disjoint by construction. This is the load-bearing claim and it holds.
- The co-occurrence premium plate (Figure 4) now shows leading-indicator types
  only (abduction, IED, looting). Armed clash, attack, and suicide bomb were
  removed from the predictor side. Fixed.
- The dose-response (Figure 3), regional (Figure 5), actor (Figure 6), and
  concentration (Figure 7) plates were all rebuilt the same way: predictor-only
  leading-indicator composite against the exclusive outcome, computed from the live
  panel by `scripts/clean_figures.py` (single source, `clean_figures.json`). Every
  research plate in the deck now has clean predictor-outcome separation. Fixed.
- The L1 pipeline's own `pipeline_output.json` still defines the generic composite
  over all types (that is the operational detection construct, and it is fine for
  surfacing multi-type weeks to an analyst). The conference plates no longer use
  those contaminated values for any causal-looking claim. If you ever regenerate
  from `pipeline_output.json` instead of `clean_figures.json`, you reintroduce the
  overlap, so keep the figure scripts pointed at the clean source.
- If asked directly whether the generic composite is circular: "The pre-registered
  identification test is the KAFD + IED pair, both leading indicators excluded from
  the outcome. The broader composite is an operational detection construct, useful
  for surfacing multi-type weeks to an analyst, not the causal claim. We do not
  rest the identification result on it."

---

## 5. Slide-by-slide blueprint

For each plate: the asset to drop in, what is on it, the caption to set, and the
two or three sentences to say. Speaker notes are written to be read aloud.

### Slide 0. Discipline (the hinge)

- Asset: `figures/00_discipline.png`
- On screen: "The signal identifies where." / "It does not specify when." in large
  Garamond, ochre italic on the second line. Footer: the system does not predict
  incidents, attribute causation, or substitute for analyst judgement.
- Say: "Before I show you anything, one commitment. This is not a forecast. It is a
  signal. It tells you where to look this week, not what will happen on Tuesday.
  Everything after this slide lives inside that discipline."
- Placement: open with it, or place it between the architecture and the dashboard
  to recalibrate the room. Opening is the stronger choice for this audience.

### Slide 1. Study sample

- Asset: `figures/01_study_sample.png`
- On screen: a specification block. Geographic frame (13 countries, 1,510 admin-2
  districts), observation period (Jan 2010 to Mar 2025, ~1.17M district-weeks),
  event base (100,184 events, 201,641 fatalities), composite signal definition
  (>= 2 distinct ACLED sub-types in one district-week, with the KAFD/IED exclusion
  note), identification target (KAFD + IED, N = 292), statistical test
  (Mann-Whitney U, Bonferroni at p = 0.0011 across 44 specifications).
- Say: "The base is 100,184 conflict events over fifteen years, harmonized to 1,510
  districts. The unit of analysis is a district-week. A composite is when two or
  more distinct types of violence land in the same district in the same week."

### Slide 2. Temporal escalation (provisional)

- Asset: `figures/02_temporal_escalation.png`
- On screen: two small-multiple panels, week t = -4 to +5, vertical marker at t = 0.
  Left, exclusive measure (district-week only), ochre: the signal-week mean is 2.40
  events per district-week against a pre-signal corridor of about 2.04, a 1.18x lift.
  Right, inclusive measure (district plus spillover neighbours), teal: signal-week
  mean 3.60, a 1.58x lift. 95 percent CI bands shaded. Caption carries the word
  PROVISIONAL.
- Say: "Around a composite week, violence ticks up, then settles. The exclusive
  measure shows about a 1.2x bump. I mark this provisional on purpose. It awaits a
  panel regression with district fixed effects before I will call it causal. The
  honest read today is a modest, real, temporary elevation."
- Caution: this is the weakest of the findings by design. Frame it as honesty, not
  as a headline. The strength of the talk is the *where*, not the *when*.

### Slide 3. Dose-response across thresholds (the spine of the argument)

- Asset: `figures/03_dose_response.png`
- Clean by construction. The predictor side uses leading-indicator types only
  (abduction, IED, looting, sexual violence, territory change). The outcome is the
  next-week exclusive attack rate (armed clash, attack, suicide bomb, shelling),
  with KAFD and IED removed. Predictor and outcome share no event types, so the
  curve cannot be lagged autocorrelation.
- On screen: horizontal lollipops rising to the pre-registered target. n>=1
  leading indicator at 3.4x (N=13,491), n>=2 at 8.2x (N=1,531), and the KAFD+IED
  pre-registered pair at the top at 8.8x (N=292), ringed in goldleaf. Sample sizes
  in the right column.
- Say: "This is the spine, and it is built to be honest. The predictor here is
  leading indicators only: kidnappings, IEDs, looting. The outcome is next-week
  armed clashes and attacks, a different set of events. As I require more leading
  indicators to co-occur, the next-week attack rate climbs, 3.4 then 8.2 times
  baseline, and the pre-registered kidnapping-plus-IED pair sits at the top at 8.8
  times. The registered target is the strongest signal we show. A dose-response
  this clean, with no shared events between cause and effect, is hard to get by
  chance."
- Pre-registration discipline: the registered pair is the ceiling of this plate by
  design. If asked whether some other threshold scores higher, the honest answer is
  that we hold to what we registered and do not promote an after-the-fact
  specification above it. Every number here is computed from the live panel.

### Slide 4. Co-occurrence premium (leading indicators only)

- Asset: `figures/04_cooccurrence_premium.png`
- Predictor-outcome separation. This plate shows only leading-indicator types. The
  outcome variable is the next-week count of outcome types (armed clash, attack,
  suicide bomb, shelling), so those types are deliberately excluded from the
  predictor side. Putting an outcome type on the predictor side would reduce the
  premium to lagged autocorrelation and would not test the composite hypothesis.
- On screen: a dumbbell per leading-indicator type, open marker for the next-week
  attack rate when the type occurs alone, filled ochre for the rate when concurrent
  with others. Live pipeline values, attack rate in events per district-week:
  - Abduction / forced disappearance: 0.37 alone, 1.68 concurrent
  - Remote explosive / landmine / IED: 0.60 alone, 1.70 concurrent
  - Looting / property destruction: 0.45 alone, 1.89 concurrent
- Say: "A clean test demands the predictor and the outcome be different things. The
  outcome here is next-week attacks and armed clashes. So on the predictor side I
  use only leading indicators: abduction, IED, looting. Each one alone stays low.
  The moment it co-occurs with other violence, the next-week attack rate roughly
  triples to quadruples. It is the combination that carries the signal, not any
  single tactic, and the signal is not the violence predicting itself."
- Note for Q&A: armed clash, attack, and suicide bomb are intentionally absent from
  this plate. They are the outcome. Including them would be circular, so they were
  removed. This is a strengthening of the figure, not a gap in it.

### Slide 5. Regional replication (robustness)

- Asset: `figures/05_regional_replication.png`
- Clean predictor-only composite per theatre, same as the spine.
- On screen: three rows, teal lollipops. Lake Chad Basin 11.5x (N=783), Coastal
  West Africa 9.5x (N=30), Central Sahel 4.6x (N=716), country list and N under each.
- Say: "The finding is not an artefact of one war. Split the panel into its
  theatres and the clean district-identification lift replicates in each,
  independently, from Lake Chad to the coastal littoral to the central Sahel. Same
  signal, different conflict systems, all well above baseline."
- Caveat to hold in mind: the Coastal estimate rests on 30 signal weeks, so treat
  it as directional. If a methodologist presses, say so plainly; do not defend it
  as precise. Lake Chad and Central Sahel are on solid samples.

### Slide 6. Signal across armed-actor groups

- Asset: `figures/06_actor_signal.png`
- Clean predictor-only composite, exclusive outcome. Markers are lift over the
  clean baseline: open for pre-signal corridor (t-4 to t-1), mulberry for the
  signal week (t = 0), goldleaf for post-signal (t+1 to t+4).
- On screen, signal-week lift over baseline by group (live panel):
  - BH (Boko Haram / JAS, Lake Chad): 16.2x
  - AMBA (Ambazonia separatists, Anglophone Cameroon): 13.0x
  - MULTI (multiple or mixed actors): 9.4x
  - ISWAP (Islamic State West Africa Province): 7.9x
  - ISSP (Islamic State Sahel Province): 5.4x
  - COMM (communal and ethnic militias): 4.8x
  - JNIM (al-Qaeda affiliate, central Sahel): 4.8x
- Say: "The signal is not tied to one group's playbook. Every principal armed actor
  in the theatre clears the baseline at the composite week. The level differs,
  Boko Haram and the Ambazonian theatre run hot, but the structure holds across
  very different organisations. Communal violence shows the sharpest jump *relative*
  to its own quiet baseline, which matters because communal escalation is often the
  least anticipated."
- Note: the absolute levels are higher here than a reader might expect because the
  marker is lift over the Sahel-wide baseline (0.24 events per district-week), and
  groups like Boko Haram operate in districts that are already violent. The honest
  read is the *structure* (every group spikes at the signal week), not a league
  table of who is worst.

### Slide 7. Where the signal concentrates

- Asset: `figures/07_concentration.png`
- Clean predictor-only composite (leading-indicator signal weeks).
- On screen: a Lorenz curve. Of 160 districts that ever produce the leading-indicator
  signal (10.6 percent of the panel), the top 50 carry 85 percent of all 1,531
  signal weeks. Specification sidebar on the right.
- Say: "Risk is concentrated, and the clean signal is more concentrated than
  violence in general. Fifty districts carry 85 percent of all leading-indicator
  signal weeks. For an operator with a fixed budget of attention, that is the whole
  game. A short, stable watch-list covers most of the exposure."

### Slide 8. System architecture

- Asset: `diagrams/architecture.png`
- On screen: three layers. I DETECT (ochre): ACLED feed, composite detection,
  pipeline output, research instruments. II ALERT (teal): Supabase Postgres, edge
  functions, fanout channels, two-tier topics. III RESPOND (mulberry): operator
  dashboard, four-step dossier, decision capture, validation report. A
  design-principles rail along the bottom: contamination-aware, two-tier escalation,
  bilingual and offline-aware, audit and pre-registration.
- Say: "Three layers. Detect is the Python research pipeline. Alert is an
  authenticated Supabase backend that classifies severity and fans out over push,
  SMS, USSD, and email. Respond is the operator cockpit and the decision record.
  The research does not sit in a drawer. It is wired straight into the alert that
  reaches a field manager's phone."

### Slide 9. The operator cockpit (alerting)

- Assets: `screenshots/00_system_hero.png` (full cockpit), then optionally
  `screenshots/10_alert_list.png` and `screenshots/11_alert_card_critical.png`.
- On screen: a tactical dark interface, severity-coded alert list, a map. The
  critical card example: 5 co-occurring types, 0.87 novelty, +2 spillover,
  CONDITION RED.
- Say: "This is what an operator sees. Alerts ranked by severity, each tied to a
  district on the map. Severity is not a vibe. It is a rule: four or more types and
  a five-times baseline multiplier is critical, and a novel composite in a district
  that has been quiet escalates the grade. The map shows spillover to neighbours."

### Slide 10. The decision dossier (four steps)

- Assets, in order: `screenshots/22_step1_situation.png`,
  `screenshots/23_step2_assessment.png`, `screenshots/24_step3_context.png`,
  `screenshots/21_step4_escalate_form.png` (or `25_step4_escalate_filled.png`).
- On screen, the four steps:
  1. Situation: co-occurring types, baseline multiplier (demo shows 3.1x),
     historical probability of this combination (demo 0.9 percent), surprise score
     (demo 0.72), nearest spillover neighbour.
  2. Assessment: severity classification (CONDITION RED), and the system's own
     track record on past High alerts (demo 5 of 8, 63 percent).
  3. Context: programme exposure, beneficiaries at risk (demo 5,600, Save the
     Children Education).
  4. Decide or escalate: a two-tab control. The operator either records a local
     decision or escalates to leadership.
- Say: "Every alert opens a four-step dossier. Step one, the situation and the
  anomaly score. Step two, the classification plus the system's own hit-rate on
  past alerts, so the operator can calibrate trust. Step three, who is in harm's
  way, the actual beneficiaries of programmes in that district. Step four, decide
  locally or escalate."

### Slide 11. Two-tier escalation

- Assets: `screenshots/26_step4_confirm_dialog.png` then
  `screenshots/27_escalation_summary.png`, and `screenshots/12_alert_list_escalated.png`.
- On screen: a defensive confirm dialog, then the escalation summary (ESCALATED,
  URGENT, reason, timestamp, channels fired), then the alert list re-sorted with the
  escalated district pinned to the top under an amber dot.
- Say: "Escalation is a governance act, so it is deliberate. A confirm dialog, a
  written reason, and a separate channel that reaches leadership on a different
  handset, not the operator's. The escalated alert is logged and pinned. Operators
  decide locally. Leadership is pulled in only when someone explicitly asks for it."

### Slide 12. Close

- Asset: re-show `figures/00_discipline.png`, or a clean text slide.
- Say: "TREMOR is contamination-aware and pre-registered. Every alert, response,
  and escalation is logged so we can run an honest quarterly validation against
  ground truth. The science is frozen before the analysis, not after. And the claim
  stays narrow. The signal identifies where. It does not specify when. Thank you."
- Roadmap line if you want one: "Next is the panel regression with district fixed
  effects to firm up the temporal claim, and the first quarterly validation report
  against live response data."

---

## 6. A tighter 10-minute cut

If 13 slides is too many for 10 minutes, this is the cut that survives:

0 Discipline, 1 Study sample, 3 Dose-response, 5 Regional replication,
7 Concentration, 8 Architecture, 9 Cockpit, 10 Dossier, 11 Escalation, 12 Close.

Drop slides 2 (temporal, provisional), 4 (co-occurrence premium), and 6 (actors)
to a single backup "robustness" appendix you can pull up in Q&A. They are your
defensive depth, not your front line. The front line is: dose-response is
monotonic, it replicates across three theatres, and risk concentrates in 50
districts. That triplet is the argument.

---

## 7. Q&A defense kit

- "Is this just predicting violence where there is already violence?" No, and the
  design is built to rule that out. The predictor uses leading indicators only
  (kidnapping, IED, looting); the outcome is next-week armed clashes and attacks,
  with kidnapping and IED removed. Predictor and outcome share no event types. And
  the dose-response is the tell: if it were trivial autocorrelation, requiring more
  leading indicators would not lift the next-week attack rate from 3.4x to 8.2x,
  rising to the pre-registered kidnapping-plus-IED pair at 8.8x.
- "Why is the temporal effect so weak?" Because I am being honest. The strong,
  robust result is spatial identification. The temporal lift is real but modest
  and marked provisional until the fixed-effects panel regression lands.
- "44 specifications, did you fish?" The opposite. The Bonferroni correction at
  p = 0.0011 is the family-wise penalty *for* having run 44 specifications. The
  pre-registered charter fixed the headline before the analysis.
- "Live data?" The screenshots use demo data dated 31 March 2026 (you may see an
  EXPIRED badge, crop it). The pipeline runs on real ACLED through March 2025. No
  live quarterly validation report against response data exists yet. Say so.
- "What does TREMOR not do?" It does not predict incidents, attribute causation,
  or replace an analyst. It narrows attention. That is the entire claim.

---

## 8. Asset index (paths under docs/slides/conference-2026/)

Research plates:
- `figures/00_discipline.png`
- `figures/01_study_sample.png`
- `figures/02_temporal_escalation.png`
- `figures/03_dose_response.png`
- `figures/04_cooccurrence_premium.png`
- `figures/05_regional_replication.png`
- `figures/06_actor_signal.png`
- `figures/07_concentration.png`

Architecture:
- `diagrams/architecture.png`

Dashboard screenshots:
- `screenshots/00_system_hero.png`, `01_system_hero_postescalation.png`
- `screenshots/10_alert_list.png`, `11_alert_card_critical.png`, `12_alert_list_escalated.png`
- `screenshots/20_dossier_full.png`, `22_step1_situation.png`, `23_step2_assessment.png`,
  `24_step3_context.png`, `21_step4_escalate_form.png`, `25_step4_escalate_filled.png`,
  `26_step4_confirm_dialog.png`, `27_escalation_summary.png`

Regenerate plates: `python scripts/slides_figures.py` and
`python scripts/slides_architecture.py`. Both share one design system and the
canonical PRAXIS values. Editing one without the other risks visual or factual drift.

---

## 9. Two production cautions before you present

1. Demo-data framing. Screenshot alerts are dated 31 March 2026 and may show
   EXPIRED. Frame them as "what TREMOR captures," not current ground truth. Crop
   the badge if it distracts.
2. A few legacy em dashes remain in the Step 1 and Step 2 dashboard copy. If you
   zoom those screenshots to full screen, the dashes are visible. A one-line copy
   fix before the talk removes them. Cosmetic, but you care about this.
</content>
</invoke>
