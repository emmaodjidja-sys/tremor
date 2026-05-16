# Escalation Workflow (P2 #16) — Design Spec

**Date:** 2026-05-16
**Branch:** main
**Scope:** Final feature gating release to the AI for Good conference demo

## 1. Intent

A field operator viewing a dossier on a critical alert must be able to bump the decision up to leadership when the choice (typically a programme pause) is outside their authority — with an attached reason, an audit trail, and a re-notification to a separate audience.

The conference narrative: **"this is what governance of an early-warning system actually looks like."** Operator on stage receives an alert, opens the dossier, decides they cannot pause the programme unilaterally, escalates with a one-line reason. A second device — leadership's phone — lights up on a distinct ntfy topic. The dossier now displays the escalation banner with originator, reason, timestamp, and channels fired.

## 2. Data Model

### 2.1 New table: `alert_escalations`

Mirrors `alert_responses` for governance independence (an alert can be escalated, then responded-to by the escalation recipient — two rows, two actors, clean audit chain).

```sql
CREATE TABLE public.alert_escalations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_id UUID NOT NULL REFERENCES public.alerts(id),
  escalated_by UUID NOT NULL REFERENCES public.users(id),
  reason TEXT NOT NULL CHECK (length(reason) BETWEEN 1 AND 280),
  priority TEXT NOT NULL DEFAULT 'standard'
    CHECK (priority IN ('standard','urgent')),
  notified_channels TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_escalations_alert ON public.alert_escalations(alert_id);
CREATE INDEX idx_escalations_user ON public.alert_escalations(escalated_by);
```

Migration file: `supabase/migrations/00006_alert_escalations.sql`. The same migration enables RLS and adds two policies:

- **SELECT** — granted to any authenticated user whose `users.role` is `admin`, `security_analyst`, or `programme_manager` (same audience that already reads `alert_responses`). This is what the dashboard's `useAlerts` hydration call exercises.
- **INSERT** — restricted to `auth.uid() = escalated_by`. The edge function writes with the service role and therefore bypasses RLS for the insert; this policy exists as defence-in-depth in case a future client path tries to insert directly.

### 2.2 No new columns on `alerts`

`alerts.status` already permits `'escalated'` via the existing CHECK constraint. The escalation submit flow updates `alerts.status = 'escalated'` in the same transaction as the `alert_escalations` insert (server-side via the new edge function, not client-side trust).

### 2.3 TypeScript types (`dashboard/src/lib/types.ts`)

```ts
export type EscalationPriority = "standard" | "urgent";

export interface AlertEscalation {
  id: string;
  alert_id: string;
  escalated_by: string;
  reason: string;
  priority: EscalationPriority;
  notified_channels: NotificationChannel[];
  created_at: string;
}
```

## 3. Edge Function: `escalate-alert`

New function at `supabase/functions/escalate-alert/index.ts`. Mirrors `send-test-alert`'s shape but with these contract differences:

**Request body:**
```json
{
  "alert_id": "uuid",
  "reason": "1-280 chars",
  "priority": "standard | urgent"
}
```

**Auth:** verifies the Supabase JWT from the `Authorization` header, derives `escalated_by` from `auth.uid()`. Never trusts a body-supplied user id.

**Sequence:**

1. Read alert row by `alert_id`. Reject 409 if `status` is already `'escalated'` or `'retracted'`.
2. Insert `alert_escalations` row (service-role client).
3. Update `alerts.status = 'escalated'`.
4. Fire notifications in parallel (`Promise.allSettled`):
   - **ntfy push** to topic `Deno.env.get("NTFY_ESCALATION_TOPIC")` (default `tremor-escalations-eo`). Title pattern: `TREMOR ESCALATION: {admin2}, {country}`. Body includes reason + originator name + priority. ntfy priority `5` if `urgent`, `4` otherwise.
   - **SMS** to `Deno.env.get("AT_ESCALATION_PHONE")` (fall back to `AT_ADMIN_PHONE` if unset). Only fires when `priority === 'urgent'` OR `alert.severity === 'critical'`.
   - **Email** to `Deno.env.get("ESCALATION_EMAIL")` via Resend. Always fires when key + address are configured.
5. Write `notification_log` rows for each dispatch (channel, status, error_message).
6. Update the inserted `alert_escalations.notified_channels` with the list of channels that returned ok.
7. Audit log: `action='alert_escalated'`, `resource_type='alert'`, `resource_id=alert.id`, `metadata={priority, channels_fired_count, escalated_by}`.
8. Return `{ ok: true, escalation_id, alerts_status: 'escalated', notified_channels }`.

**Failure handling:** if step 2 or 3 fails, abort and return 500 — never partial-state. Notification failures (4) are non-fatal; logged but the escalation still succeeds (matches the alert-processor pattern). If *all* channels fail, surface a warning in the response so the UI can show a degraded-mode banner.

## 4. Client Library (`dashboard/src/lib/auth.ts`)

```ts
export interface EscalationResult {
  escalation_id: string;
  notified_channels: NotificationChannel[];
}

export async function submitAlertEscalation(
  alertId: string,
  payload: { reason: string; priority: EscalationPriority }
): Promise<EscalationResult> {
  const { data, error } = await supabase.functions.invoke("escalate-alert", {
    body: { alert_id: alertId, ...payload },
  });
  if (error) throw error;
  return data as EscalationResult;
}
```

Why a function call (not a direct insert + update from the client): keeps the two writes atomic from the client's perspective, runs notifications server-side (no client API keys), and lets RLS stay strict on the escalations table (only the edge function's service-role context inserts).

## 5. State (`dashboard/src/stores/alertStore.ts`)

Two changes:

### 5.1 Fix `sortedAlerts()`

Include `'escalated'` in the visible filter and sort it **above** active (escalated demands attention). The status precedence becomes:

```
escalated > active > responded
```

Within the same status, retain existing tiebreakers (expired-last, then severity).

### 5.2 Add `escalationMap`

Mirror the `responseMap`/`outcomeMap` pattern:

```ts
escalationMap: Map<string, {
  escalationId: string;
  reason: string;
  priority: EscalationPriority;
  notified_channels: NotificationChannel[];
  created_at: string;
}>;
setEscalationData: (alertId, data) => void;
```

Hydrated by `useAlerts` on initial fetch (`SELECT * FROM alert_escalations WHERE alert_id IN (...)`).

## 6. UI

### 6.1 Dossier Step 4 — two-path control

`Dossier.tsx` Step 4 currently renders `<ResponseForm />` directly. Wrap it in a tab control:

```
┌──────────────────────────────┬──────────────────────────────┐
│  I CAN DECIDE  (default)     │  ESCALATE TO LEADERSHIP       │
└──────────────────────────────┴──────────────────────────────┘
[ tab body: ResponseForm OR EscalationForm ]
```

- Tabs use the existing tactical-mono pill style (no Tailwind plugin needed; matches `RESPONSE_TYPES` selector pattern in `ResponseForm.tsx:201-218`).
- If `alert.status === 'escalated'`, tab control hidden and an "ESCALATED" summary card renders instead (see 6.3).
- If `alert.status === 'responded'`, the existing responded-summary path takes over as today.

### 6.2 New component: `EscalationForm.tsx`

Fields:

1. **Reason** — `<input>` 1-line, `maxLength={280}`, monospace, required. Placeholder: `"Why does this need leadership review?"`. Live char counter at right (`{n}/280`).
2. **Priority** — segmented control `STANDARD | URGENT`. URGENT highlighted amber when selected; explanatory caption: "Urgent fires SMS to leadership immediately."
3. **Recipients preview** — static read-only block for the conference:
   ```
   → Country Director
   → Security Lead
   → Programme Director
   ```
   With small caption "via push, SMS, email." Real per-country roster lookup is deferred (out of scope).
4. **Submit** — uses the same confirmation modal pattern as `ResponseForm.tsx:151-180`. Modal copy: `"Escalate {admin2}, {country} to leadership with priority {STANDARD|URGENT}? This cannot be undone from the dashboard."`
5. **Error band** — bottom of form, matches `ResponseForm` error styling.

Demo mode (`user.id === 'demo-user-001'`) bypasses the edge function call, locally mutates store (status → escalated, escalationMap populated with synthesized payload), and shows a toast: `"Escalation sent. Leadership notified via push, SMS, email."`

### 6.3 Escalated summary card (replaces tabs when `status === 'escalated'`)

Renders inside Step 4 instead of the tab control. Visual treatment: amber border (`alert-elevated/30`), amber dot, "ESCALATED" pill, then:

```
ESCALATED  •  URGENT (if priority=urgent)
{reason text}
— Originator name • timestamp
Channels fired: PUSH · SMS · EMAIL
```

If `notified_channels.length === 0` (all failed), show degraded-mode caption: `"Notification dispatch failed — verify recipients."`

### 6.4 `AlertCard.tsx` — status indicator

Add escalated branch alongside the existing responded branch (current code at `AlertCard.tsx:116-134`):

```tsx
{alert.status === 'escalated' ? (
  <>
    <div className="w-2 h-2 rounded-full bg-alert-elevated" />
    <span className="text-[9px] font-mono text-alert-elevated uppercase">
      {t("alert_card.escalated")}
    </span>
  </>
) : alert.status === 'responded' ? (
  /* existing */
) : (
  /* existing */
)}
```

Amber dot (`alert-elevated`) for escalated — distinct from cyan-responded and red-active.

### 6.5 Toast / live confirmation

A transient confirmation appears in the dossier header strip for ~4s after a successful escalation: `"Escalation dispatched. Channels: push, SMS, email."` Implementation: local `useState` flag inside `EscalationForm` that renders a small pill above Step 4, cleared by `setTimeout`. No new dependency, no global toast layer — matches the rest of the dashboard's "local UI state per component" pattern.

## 7. i18n

New namespace keys to add to both `en.json` and `fr.json` (no `[FR]` placeholders on this feature):

```
alert_card.escalated
dossier.escalate_tab
dossier.respond_tab
escalation.title
escalation.reason_label
escalation.reason_placeholder
escalation.priority_label
escalation.priority_standard
escalation.priority_urgent
escalation.priority_caption
escalation.recipients_heading
escalation.recipient_country_director
escalation.recipient_security_lead
escalation.recipient_programme_director
escalation.recipients_via
escalation.submit
escalation.confirm_title
escalation.confirm_body
escalation.summary_title
escalation.summary_channels
escalation.summary_failed
escalation.toast_success
errors.escalation_failed
```

~22 strings. EN authored from scratch; FR translated by hand (operator-grade French, not machine translation).

## 8. Tests

### 8.1 Unit (`dashboard/src/stores/__tests__/alertStore.test.ts`)

Extend existing suite:

- `sortedAlerts()` includes escalated alerts (new test).
- `sortedAlerts()` ordering: escalated > active > responded (new test).
- `setEscalationData` populates the map and is keyed by alert_id (new test).
- Existing active+responded filter test stays green.

### 8.2 Unit (`dashboard/src/components/__tests__/EscalationForm.test.tsx`)

New test file:

- Renders with disabled submit when reason empty.
- Reason char counter updates as user types.
- Priority toggle switches between standard/urgent.
- Submit opens confirmation modal; cancel dismisses it.
- Confirm submit calls `submitAlertEscalation` in real mode; in demo mode calls store mutators directly and shows toast.
- Error surface displays `errors.escalation_failed` when the helper throws.

### 8.3 Integration

`useAlerts` hydrates `escalationMap` from `alert_escalations` table on fetch — covered by extending the existing `useAlerts` test if one exists, otherwise smoke-only.

### 8.4 Manual demo-mode walkthrough (checklist, not automated)

1. Log in as demo-user-001, open a CRITICAL alert dossier.
2. Click ESCALATE TO LEADERSHIP tab.
3. Type reason, pick URGENT, submit, confirm modal.
4. Dossier swaps to escalated summary card; AlertCard shows amber escalated badge.
5. Alert remains visible in left rail, sorted above active alerts.
6. Refresh page (demo mode) — escalation state persists in session (zustand keeps it across navigation but not page reload; this is acceptable for demo).

## 9. Conference live-demo notes (out-of-scope but tracked)

For a *live-Supabase* run on conference floor (not just demo-user-001 mode), the env vars below must be set in the deployed Supabase project:

- `NTFY_ESCALATION_TOPIC=tremor-escalations-eo`
- `AT_ESCALATION_PHONE=<leadership demo phone>` (or fall back to `AT_ADMIN_PHONE`)
- `ESCALATION_EMAIL=<demo email>`

Leadership phone subscribes to `tremor-escalations-eo` on ntfy.sh app. Two-stage notification flow is then visible: operator phone fires on a normal alert insert; leadership phone fires only when operator escalates.

No new seed migration needed for escalation — `00006_demo_historical_alerts.sql` (mentioned for hit-rate seeding) is a separate workstream.

## 10. Acceptance criteria

- Operator can escalate a critical alert from the dossier with a required reason and priority, with explicit confirmation.
- Escalation creates an audit row in `alert_escalations` and flips `alerts.status` to `'escalated'`.
- Escalation triggers ntfy push to the escalation topic; SMS fires under the documented conditions; email fires when configured.
- Failed channel dispatches do not abort the escalation; they are logged and surfaced in the response payload.
- The dashboard left-rail keeps escalated alerts visible and ranks them above active.
- Demo mode (`demo-user-001`) is fully functional without network access.
- EN and FR i18n strings authored for the entire escalation feature (no `[FR]` placeholders introduced).
- All new unit tests pass; existing alertStore tests stay green.

## 11. Non-goals (defer or out of scope)

- Per-country / per-organisation escalation roster lookup (recipients are static labels for the demo).
- Un-escalating (no "retract escalation" affordance — escalations are append-only by policy).
- Realtime multi-operator sync of escalations (single-operator demo as with the rest of the dashboard).
- General FR placeholder backlog sweep (~120 strings remain elsewhere in the app; separate workstream).
- Demo historical alerts seed migration (`00006_demo_historical_alerts.sql`) for live-DB hit-rate panel.
