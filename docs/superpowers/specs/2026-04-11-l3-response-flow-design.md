# TREMOR L3 Response Flow — Design Spec

## Purpose

Complete the DETECT → ALERT → RESPOND loop. Users can record their
decision after reviewing a situation brief, closing the accountability
chain for the conference demo.

## Location

Collapsible "YOUR RESPONSE" section at the bottom of the Dossier
component, below spillover vectors and data source attribution.

## Form Fields

1. **Response type** — 4 segmented buttons (same style as briefing type):
   - Posture Adjustment
   - Programme Modification
   - Programme Pause
   - No Action
   Maps to `alert_responses.response_type`.

2. **Actions taken** — 3 checkboxes pre-populated from the current
   briefing type's recommended actions. User checks what they actually
   did. Maps to `alert_responses.actions_taken` (JSONB array).

3. **Notes** — single-line text input, optional.
   Maps to `alert_responses.notes`.

4. **SUBMIT** — persists to `alert_responses` table, updates alert
   status from "active" to "responded".

## After Submit

- Form collapses into a read-only summary: response type, action
  count, and timestamp.
- Alert card in sidebar shows "RESPONDED" indicator (small green dot).
- Alert remains visible but is visually de-emphasized (lower opacity).
- Dossier header shows response status.

## Demo Mode

Response stored in Zustand alertStore only (no Supabase call). Alert
object updated in-place with `status: "responded"`. Same pattern as
preferences drawer demo mode.

## Files to Create/Modify

- `src/components/ResponseForm.tsx` — new component
- `src/lib/auth.ts` — add `submitAlertResponse()` function
- `src/stores/alertStore.ts` — add response tracking state
- `src/components/Dossier.tsx` — render ResponseForm at bottom
- `src/components/AlertCard.tsx` — show RESPONDED badge
- `src/i18n/en.json` — add response form i18n keys
- `src/i18n/fr.json` — add French translations

## RLS

`alert_responses` table already has:
- `responses_insert`: `responded_by = auth.uid()`
- `responses_read`: filtered by alert country matching user preferences
- `responses_update`: own responses within 24 hours only

No schema changes needed.
