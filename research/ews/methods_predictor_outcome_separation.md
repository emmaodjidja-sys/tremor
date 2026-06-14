# Methods note: predictor-outcome separation in the composite-signal test

For PRAXIS Working Paper 01. Drop-in footnote and a longer methods paragraph.
Numbers computed by `scripts/clean_figures.py` on the March 2026 ACLED extract.

## Short version (footnote)

The outcome is the next-week count, in the same district, of the four exclusive
outcome types: armed clash, attack, suicide bomb, and shelling. To avoid
predictor-outcome overlap, no outcome type may appear on the predictor side of any
identification test. The pre-registered identification target, the co-occurrence
of kidnapping (KAFD) and improvised explosive devices (IED), satisfies this by
construction: both are leading indicators, and both are removed from the outcome
count (the "exclusive" outcome). The dose-response, regional, actor, and
concentration analyses use a predictor built only from leading-indicator types
(abduction, IED, looting, sexual violence, and territorial change), so that the
predictor and the outcome share no event types and the measured association cannot
reduce to lagged autocorrelation of violence on itself. The broader all-type
composite is retained only as an operational detection construct for surfacing
multi-type weeks to an analyst; it is not used for any identification claim.

## Longer version (methods paragraph)

Let a district-week be the unit of analysis. We partition ACLED sub-event types
into an outcome set O = {armed clash, attack, suicide bomb, shelling} and a
leading-indicator set L = {abduction or forced disappearance, remote
explosive/landmine/IED, looting or property destruction, sexual violence,
government regains territory, non-state actor overtakes territory}. The outcome
variable is y(d, w+1), the count of O-type events in district d during ISO-week
w+1. Identification tests therefore draw their predictor only from L, ensuring
O and L are disjoint and that y cannot enter the predictor at any lag.

The pre-registered target is the kidnapping-plus-IED pair: district-weeks in which
at least one abduction and at least one IED event co-occur (N = 292). Measured
against the exclusive outcome over a clean baseline of 0.2412 O-events per
district-week (drawn from non-composite weeks), this pair yields a next-week
district-identification lift of 8.8x.

The dose-response generalises the predictor to "at least k distinct
leading-indicator types co-occurring in the week," for k = 1, 2, and rises to the
pre-registered pair as its ceiling: 3.4x at k>=1 (N = 13,491), 8.2x at k>=2
(N = 1,531), and 8.8x at the registered KAFD+IED pair (N = 292). Because predictor
and outcome share no event types, this gradient is not mechanical persistence of
violence; requiring more distinct leading indicators selects district-weeks whose
subsequent attack rate is higher. We report the dose-response only up to the
pre-registered target and do not promote higher unregistered thresholds above it,
to preserve the integrity of the pre-registration.

The same leading-indicator composite (k>=2) replicates the identification result
within each conflict theatre: Lake Chad Basin 11.5x (N = 783), Coastal West Africa
9.5x (N = 30, reported as directional given the thin sample), and Central Sahel
4.6x (N = 716). The signal is spatially concentrated: of the 160 districts that
ever produce the leading-indicator composite, the top 50 account for 85 percent of
all 1,531 signal weeks.

## Why the all-type composite is kept separately

The operational system (TREMOR) still flags any week in which two or more distinct
sub-event types co-occur, including outcome types, because an analyst wants to see
multi-type escalation as it happens. That detection construct is deliberately
broader than the identification predictor. The distinction is stated explicitly so
that the operational alert threshold is not mistaken for the causal-identification
specification. The two serve different purposes: detection maximises analyst
recall; identification preserves predictor-outcome separation.

## Reproduction

`python scripts/clean_figures.py` rebuilds all four clean measures from the live
panel and writes `docs/slides/conference-2026/clean_figures.json`. The baseline
(0.2412) and the KAFD+IED anchor (8.8x) reproduce the headline exactly, which
confirms the clean computation is consistent with the L1 pipeline.
