# TREMOR Decision Layer Upgrade -- Design Spec

Consolidated findings from two expert panels: systems architecture (5 experts) and UI/UX (5 experts). 24 gaps identified, merged and priority-ranked for conference readiness.

## Scope

Upgrade the L3 RESPOND layer and supporting UI to close accountability gaps, fix silent failures, and establish institutional-grade visual hierarchy. Everything here serves one goal: when a conference attendee sees this dashboard, they should believe it could run in a FEMA operations center.

---

## P0: Conference-Critical (must ship)

### 1. Outcome Tracking UI

**Problem:** The `alert_responses` schema has `violence_outcome`, `outcome_contamination`, and `beneficiary_impact` fields that no UI ever touches. The DETECT-ALERT-RESPOND loop is open.

**Design:** New `OutcomeForm` component that appears on responded alerts after they are marked as responded. Collapsible section below the response summary in the Dossier.

Fields:
- **Violence outcome** -- 4 segmented buttons: `Materialised | Did Not Materialise | Too Early | Undetermined`
- **Outcome contamination** -- 3 segmented buttons: `Clean | Intervention Present | Undetermined`
- **Beneficiary impact** -- numeric input, integer, label: "Estimated beneficiaries affected"
- **RECORD OUTCOME** button -- persists to `alert_responses` via update (not insert), sets `response_complete_at`

Demo mode: updates Zustand alertStore in-place, same pattern as ResponseForm.

Files: `src/components/OutcomeForm.tsx` (new), `src/components/Dossier.tsx` (render OutcomeForm), `src/lib/auth.ts` (add `updateAlertOutcome()`), `src/stores/alertStore.ts` (add outcome tracking), `src/i18n/en.json` + `src/i18n/fr.json` (new keys).

### 2. Programme Presence in Dossier

**Problem:** The `programme_presence` table exists in the schema with `grantee_name`, `beneficiary_count`, `programme_type` but is never queried. Operators can't see what's at risk.

**Design:** New section in Dossier between Telemetry Data and Spillover Vectors: "PROGRAMME EXPOSURE". Shows programmes active in the alert district.

Layout:
- Section header: `PROGRAMME EXPOSURE` with programme count
- Each programme: row showing `grantee_name`, `programme_type` badge, `beneficiary_count` as large number
- Total beneficiaries at risk: sum, displayed prominently
- If no programmes found: "No registered programme presence" in muted text

Demo mode: seed 2-3 programme_presence records in DEMO_ALERTS data or as a parallel demo dataset.

Files: `src/components/ProgrammeExposure.tsx` (new), `src/components/Dossier.tsx` (render it), `src/hooks/useProgrammePresence.ts` (new), `src/lib/types.ts` (add ProgrammePresence interface), `src/i18n/en.json` + `src/i18n/fr.json`.

### 3. Silent Error Handling Fix

**Problem:** Empty `catch {}` blocks in ResponseForm, PreferencesDrawer, and PipelineHealth. Failed writes produce zero user feedback.

**Design:** Add visible error states to all three components:
- ResponseForm: red error banner above submit button: "Response could not be saved. Check your connection and try again."
- PreferencesDrawer: same pattern above Apply button
- PipelineHealth: show "Pipeline Unknown" state instead of silently showing nothing
- All error banners: `text-[10px] font-mono text-alert-critical border border-alert-critical/30 px-3 py-2`

Files: `src/components/ResponseForm.tsx`, `src/components/PreferencesDrawer.tsx`, `src/components/PipelineHealth.tsx`, `src/i18n/en.json` + `src/i18n/fr.json`.

### 4. Response Persistence on Reload

**Problem:** `alertStore` has no fetch for responses. Page refresh loses all response state. Alert cards only show "RESPONDED" for the current session.

**Design:** When alerts are fetched, also fetch `alert_responses` for the user's alerts. Merge response status into alert objects. The `useAlerts` hook should join alert status from the DB, not rely on in-memory state alone.

Demo mode: persist demo responses to localStorage so they survive refresh.

Files: `src/hooks/useAlerts.ts` (fetch response status), `src/stores/alertStore.ts` (merge response data).

### 5. Response Form Prominence

**Problem:** The expand trigger for "YOUR RESPONSE" is `text-white/30` at 10px -- nearly invisible. The most consequential action in the system is the least visible element.

**Design:**
- Remove the collapsed/expanded toggle for new (unresponded) alerts. The form should be **open by default**.
- Add a prominent section header with a colored left border matching the alert severity
- Submit button: larger, with severity-appropriate color (not just green)
- Add confirmation dialog: "You are about to record [response_type] for [district]. Confirm?"

Files: `src/components/ResponseForm.tsx`, `src/i18n/en.json` + `src/i18n/fr.json`.

### 6. Typographic Hierarchy

**Problem:** The entire UI speaks in 9-10px uppercase mono. No visual hierarchy between verdicts, context, and metadata.

**Design:** Establish three typographic tiers:

| Tier | Usage | Style |
|------|-------|-------|
| T1 -- Verdict | RED/AMBER/GREEN label, baseline multiplier, district name | 20-28px, font-black, font-mono |
| T2 -- Context | Operational meaning, recommended actions, form labels | 12-13px, font-medium, font-sans (Inter) |
| T3 -- Metadata | Timestamps, geo keys, attribution, section headers | 9-10px, font-mono, uppercase, tracking-widest |

Apply across: Dossier (primary target), AlertCard, Navbar. Do NOT change the map overlays or sentinel feed (these are already appropriately T3).

Key changes:
- Dossier district name: bump to `text-2xl` (already is, keep)
- Dossier condition label (RED/AMBER/GREEN): keep at `text-2xl font-black`
- Operational meaning text: change from `text-lg` mono to `text-base font-sans font-medium` (Inter)
- Recommended actions: change from `text-sm text-white/80` to `text-[13px] font-sans text-white/70`
- Section headers: keep at `text-[10px] font-mono uppercase` (these ARE metadata)
- Telemetry numbers (4.2x, 1.8%): keep at `text-3xl font-black`

Files: `src/components/Dossier.tsx`, `src/components/AlertCard.tsx`.

### 7. High vs Elevated Color Distinction

**Problem:** `#f59e0b` (high) and `#eab308` (elevated) are 12 hue degrees apart. Indistinguishable on projectors.

**Design:** Shift elevated to a cooler yellow-green:
- Critical: `#ff2a2a` (red) -- unchanged
- High: `#f59e0b` (orange) -- unchanged  
- Elevated: `#d4a017` (warm gold) -- actually, widen more: `#c084fc` (purple/violet) or keep warm but go to `#facc15` (brighter yellow)

Recommended: Change elevated to `#facc15` (Tailwind yellow-400) which is significantly brighter and cooler than `#f59e0b`. On a projector, bright yellow vs warm amber is clearly distinguishable.

Files: `tailwind.config.ts`, `src/components/DistrictMap.tsx` (SEVERITY_FILL), `src/components/PreferencesDrawer.tsx` (SEVERITY_COLORS).

### 8. Time-to-Expiry Countdown

**Problem:** No urgency signal. Expired alerts look identical to fresh alerts. No visual time pressure.

**Design:** 
- AlertCard: show relative time remaining: "3d left" or "EXPIRED" badge in red
- Dossier header: show "EXPIRES IN 3 DAYS" or "EXPIRED" with appropriate color
- Expired alerts: reduce opacity to 60%, show EXPIRED badge, sort below active alerts
- Color gradient: >7 days = white/40, 3-7 days = alert-elevated, <3 days = alert-critical, expired = alert-critical + strikethrough

Files: `src/components/AlertCard.tsx`, `src/components/Dossier.tsx`, `src/stores/alertStore.ts` (sort logic).

---

## P1: High Value (should ship if time allows)

### 9. Decision Staging in Dossier

Restructure Dossier from flat sections into a 4-step flow:
1. SITUATION (district, severity, detection date)
2. ASSESSMENT (traffic light, telemetry, spillover)
3. CONTEXT (programme exposure, recommended actions)
4. RESPOND (response form, outcome form)

Visual treatment: numbered steps with connecting vertical line. Current step highlighted.

### 10. Baseline Reference Framing

Change "Baseline Multiplier" label to include the reference: "4.2x district 52-week average". Add a one-line explainer below the number.

### 11. Confirmation Dialog for Response Submit

Modal confirmation: "Record [PROGRAMME PAUSE] for [SOUM, BURKINA FASO]? This action will be logged." with CONFIRM / CANCEL.

### 12. Form Semantics + Keyboard Support

Wrap ResponseForm in `<form>` element. Add `onSubmit` handler. Ensure tab order. Enter to submit.

### 13. Edit Response Within 24h

Show "Edit" link on submitted responses within 24h window. Re-opens the form pre-populated. Uses Supabase update (RLS already supports this).

### 14. Loading Skeletons

Add skeleton states for: alert list loading, dossier loading, pipeline health checking. Differentiate "loading" from "empty."

---

## P2: Polish (nice to have)

### 15. Historical Hit-Rate

Show "Similar signals in this district resolved: 3/5 times violence materialized" -- requires a query against historical alert_responses with violence_outcome.

### 16. Escalation Workflow

Add "ESCALATE" button in ResponseForm that sets alert status to "escalated" and notifies the security briefing type audience.

### 17. Unsaved Changes Guard on Preferences Drawer

Track dirty state. Show "Discard changes?" on backdrop click if preferences were modified.

### 18. Panel Visual Hierarchy

Differentiate primary content (map, dossier) from chrome (navbar, sentinel). Slightly different background opacities or subtle elevation differences.

### 19. `prefers-reduced-motion` on Sentinel Marquee

Wrap marquee animation in `@media (prefers-reduced-motion: no-preference)`. Static layout for reduced-motion users.

### 20. Touch Target Sizing

Ensure all interactive elements meet 44x44px minimum on mobile breakpoint. Add `min-h-[44px]` to buttons in ResponseForm and PreferencesDrawer.

### 21. Dossier Width Responsiveness

Change `w-[450px]` to `w-[400px] xl:w-[450px]` to give the map more room on smaller laptops.

### 22. Green Color Semantic Split

Use `alert-safe` for system health only. Introduce `alert-responded` (a blue-green like `#06b6d4`) for response status to avoid semantic overload.

### 23. Border Visibility

Bump `border-white/5` to `border-white/8` throughout Dossier section dividers.

### 24. Real-time Multi-Operator Sync

Subscribe to `alert_responses` changes via Supabase realtime. Low priority for single-operator conference demo.

---

## Files Summary

New files:
- `src/components/OutcomeForm.tsx`
- `src/components/ProgrammeExposure.tsx`
- `src/hooks/useProgrammePresence.ts`

Modified files:
- `src/components/Dossier.tsx` (major -- restructure, add new sections)
- `src/components/ResponseForm.tsx` (major -- prominence, error states, confirmation, form semantics)
- `src/components/AlertCard.tsx` (moderate -- expiry countdown, typography)
- `src/components/PreferencesDrawer.tsx` (minor -- error state)
- `src/components/PipelineHealth.tsx` (minor -- error state)
- `src/stores/alertStore.ts` (moderate -- response persistence, outcome tracking, sort logic)
- `src/hooks/useAlerts.ts` (moderate -- fetch responses)
- `src/lib/auth.ts` (minor -- add updateAlertOutcome)
- `src/lib/types.ts` (minor -- add ProgrammePresence)
- `src/pages/Login.tsx` (minor -- demo data for programme presence)
- `src/i18n/en.json` (moderate -- new keys)
- `src/i18n/fr.json` (moderate -- new keys)
- `tailwind.config.ts` (minor -- color adjustment)
- `src/components/DistrictMap.tsx` (minor -- color constant)
- `src/styles/tokens.css` (minor -- reduced motion media query)
