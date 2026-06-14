# TREMOR: findings and figures

Reference for the Data for Peace 2026 presentation. Every figure, the exact
numbers it carries, the finding it supports, and its provenance. All research
plates are in `figures/`, the system diagram in `diagrams/`, dashboard captures in
`screenshots/`. Plates are white-ground Garamond, computed from the live panel.

---

## 1. System

TREMOR (Threat Recognition and Early Monitoring for Operational Response) is a
conflict early-warning system for the Sahel and Lake Chad Basin. It ingests ACLED
conflict-event data, detects when several distinct types of violence co-occur in
the same district in the same ISO week (a composite signal), classifies severity,
and routes a structured decision dossier to a programme manager with a two-tier
operator-to-leadership escalation path.

The scientific claim is deliberately narrow: the composite signal identifies where
risk concentrates, not when an incident will occur.

- The signal identifies where. It does not specify when.
- Not a forecast. A signal.

---

## 2. Study and data

| Item | Value |
|---|---|
| Geographic frame | Greater Sahel and Lake Chad Basin, 13 countries |
| Panel | 1,510 admin-2 districts (GADM-harmonised) |
| Period | January 2010 to March 2025, ISO-week resolution |
| Unit of analysis | District-week (approximately 1.17 million) |
| Event base | 100,184 ACLED events, 201,641 fatalities |
| Statistical test | Lead-lag mean comparison, Mann-Whitney U |
| Multiple-comparison correction | Bonferroni at p = 0.0011 across 44 specifications |

The outcome variable is the next-week count, in the same district, of the four
exclusive outcome types: armed clash, attack, suicide bomb, shelling. The clean
Sahel-wide baseline rate is 0.2412 of these events per district-week.

---

## 3. Identification design and the headline result

The pre-registered identification target is the co-occurrence of kidnapping (KAFD)
and improvised explosive devices (IED) in a district-week (N = 292). Both are
leading indicators and both are removed from the outcome, so predictor and outcome
share no event types. Measured against the next-week exclusive attack rate over the
clean baseline, this pair yields an 8.8x district-identification lift.

This separation is the methodological core. Any analysis that places an outcome
type on the predictor side would measure lagged autocorrelation of violence on
itself, not a composite signal. Every identification figure below draws its
predictor only from leading-indicator types.

---

## 4. Figures

### Figure 0. Discipline · `figures/00_discipline.png`
The two commitments in large Garamond. Use to set expectations: the system detects
historically rare district-by-week patterns and measures their association with
subsequent escalation. It does not predict incidents, attribute causation, or
substitute for analyst judgement.

### Figure 1. Study sample · `figures/01_study_sample.png`
Specification block: geographic frame, observation period, event base, composite
definition (with the KAFD/IED exclusion), identification target, statistical test.
All values from Section 2.

### Figure 2. Temporal escalation, provisional · `figures/02_temporal_escalation.png`
Lead-lag from week t-4 to t+5, marker at the signal week t = 0, 95% CI bands.

| Measure | Signal-week mean | Pre-signal corridor | Lift |
|---|---|---|---|
| Exclusive (district-week only) | 2.40 | 2.04 | 1.18x |
| Inclusive (district + spillover) | 3.60 | 2.29 | 1.58x |

Finding: a modest, real, temporary elevation around the composite week. Marked
provisional pending a panel regression with district fixed effects. This is the
weakest of the findings by design and is presented as such.

### Figure 3. Dose-response · `figures/03_dose_response.png`
Clean predictor-only composite (leading-indicator types) against the exclusive
outcome. The curve rises to the pre-registered target as its ceiling.

| Predictor threshold | Lift over baseline | N district-weeks |
|---|---|---|
| n >= 1 leading indicator | 3.4x | 13,491 |
| n >= 2 leading indicators | 8.2x | 1,531 |
| KAFD + IED pair (pre-registered) | 8.8x | 292 |

Finding: requiring more co-occurring leading indicators raises the next-week attack
rate monotonically to the registered target. Because predictor and outcome share no
event types, this is not mechanical persistence. No unregistered threshold is shown
above the registered target, by design.

### Figure 4. Co-occurrence premium · `figures/04_cooccurrence_premium.png`
Next-week attack rate when a leading indicator occurs alone versus alongside other
violence. Outcome types are excluded from the predictor side.

| Leading-indicator type | Alone | Concurrent | n alone / n concurrent |
|---|---|---|---|
| Abduction / forced disappearance | 0.37 | 1.68 | 3,881 / 2,765 |
| Remote explosive / landmine / IED | 0.60 | 1.70 | 1,458 / 1,269 |
| Looting / property destruction | 0.45 | 1.89 | 2,416 / 2,668 |

Finding: each leading indicator alone stays low; co-occurrence roughly triples to
quadruples the next-week attack rate. The combination carries the signal, not any
single tactic.

### Figure 5. Regional replication · `figures/05_regional_replication.png`
The same clean predictor-only composite, decomposed by theatre.

| Theatre | Lift | N district-weeks | Countries |
|---|---|---|---|
| Lake Chad Basin | 11.5x | 783 | Nigeria, Cameroon, Chad |
| Coastal West Africa | 9.5x | 30 | Togo, Benin, Ghana, Cote d'Ivoire |
| Central Sahel | 4.6x | 716 | Burkina Faso, Mali, Niger |

Finding: the identification result replicates independently in each theatre, all
well above baseline. The Coastal estimate rests on a thin sample (N = 30) and is
directional, not precise. Western Sahel (Mauritania, Senegal, Guinea) has too few
signal weeks to estimate.

### Figure 6. Signal across armed-actor groups · `figures/06_actor_signal.png`
Lift over baseline at the signal week, by dominant actor. Markers: pre-signal
(t-4 to t-1), signal week (t = 0), post-signal (t+1 to t+4).

| Actor | Signal-week lift |
|---|---|
| Boko Haram / JAS (Lake Chad) | 16.2x |
| Ambazonia separatists (Anglophone Cameroon) | 13.0x |
| Multiple or mixed actors | 9.4x |
| Islamic State West Africa Province | 7.9x |
| Islamic State Sahel Province | 5.4x |
| Communal and ethnic militias | 4.8x |
| Jama'at Nusrat al-Islam wal-Muslimin (central Sahel) | 4.8x |

Finding: every principal armed actor clears the baseline at the composite week; the
structure holds across very different organisations. Levels are lift over the
Sahel-wide baseline, so groups operating in already-violent districts read higher.
The takeaway is the common structure, not a ranking of severity.

### Figure 7. Where the signal concentrates · `figures/07_concentration.png`
Lorenz curve of the leading-indicator signal across the 160 districts that ever
produce it. The top 50 districts carry 85 percent of all 1,531 signal weeks.

Finding: risk is highly concentrated, and the clean signal is more concentrated
than violence in general. A short, stable watch-list covers most of the exposure.

### Figure 8. System architecture · `diagrams/architecture.png`
Three layers: I DETECT (ACLED feed, composite detection, pipeline output, research
instruments); II ALERT (Supabase Postgres, edge functions, fanout channels,
two-tier topics); III RESPOND (operator dashboard, four-step dossier, decision
capture, validation report). Design principles: contamination-aware, two-tier
escalation, bilingual and offline-aware, audit and pre-registration.

---

## 5. Dashboard (screenshots/)

The operator cockpit is a tactical interface: a severity-coded alert list and a
district map. Severity is rule-based: four or more co-occurring types with a
five-times baseline multiplier is critical; a novel composite in a previously quiet
district escalates the grade.

Each alert opens a four-step dossier:
1. Situation: co-occurring types, baseline multiplier, historical probability of
   the combination, an information-theoretic surprise score, nearest spillover.
2. Assessment: severity classification and the system's own track record on past
   alerts, so the operator can calibrate trust.
3. Context: programme exposure, the beneficiaries at risk in that district.
4. Decide or escalate: a two-tab control. Local decision, or escalation to
   leadership on a separate channel and handset, behind a confirm dialog.

Screenshot files: `00_system_hero`, `01_system_hero_postescalation`,
`10_alert_list`, `11_alert_card_critical`, `12_alert_list_escalated`,
`20_dossier_full`, `21_step4_escalate_form`, `22_step1_situation`,
`23_step2_assessment`, `24_step3_context`, `25_step4_escalate_filled`,
`26_step4_confirm_dialog`, `27_escalation_summary`.

Screenshots use demo data dated 31 March 2026 (may show an EXPIRED badge). Frame as
what TREMOR captures, not current ground truth.

---

## 6. Methods note: predictor-outcome separation

The full drop-in paper footnote is at
`research/ews/methods_predictor_outcome_separation.md`. In brief:

- Outcome = next-week count of {armed clash, attack, suicide bomb, shelling}.
- Predictor (for all identification figures) = leading indicators only {abduction,
  IED, looting, sexual violence, territorial change}, disjoint from the outcome.
- The pre-registered KAFD+IED pair is clean by construction and anchors the result
  at 8.8x on baseline 0.2412.
- The dose-response is reported only up to the pre-registered target; higher
  unregistered thresholds are not promoted above it, to preserve pre-registration
  integrity.
- The broader all-type composite (13,984 weeks) is retained only as an operational
  detection construct for surfacing multi-type weeks to an analyst. It is not used
  for any identification claim.

Reproduce all clean figures: `python scripts/clean_figures.py`, then
`python scripts/slides_figures.py` and `python scripts/slides_architecture.py`.

---

## 7. Limitations, stated plainly

- The temporal effect is modest (about 1.2x) and provisional pending the
  fixed-effects panel regression. The robust result is spatial identification.
- The Coastal regional estimate rests on 30 signal weeks; report as directional.
- No live quarterly validation report against response data exists yet.
- The published Working Paper and website still carry an earlier framing (the
  2.3 / 4.0 / 5.7 / 7.5 dose-response ladder and the 10.2 / 8.3 / 2.6 regional
  values). The figures here supersede those and need reconciling in the paper.
