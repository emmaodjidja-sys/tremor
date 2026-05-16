# Escalation Workflow (P2 #16) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the operator-to-leadership escalation workflow (button → status flip → separate-channel notification) so the AI for Good conference dossier walkthrough has a complete governance loop.

**Architecture:** New `alert_escalations` table mirrors `alert_responses` (clean audit trail). New `escalate-alert` edge function performs the alert-status write and notification fan-out (ntfy on a separate topic + SMS to a separate phone + email) atomically server-side. Dossier Step 4 gains a two-tab control ("I CAN DECIDE" / "ESCALATE TO LEADERSHIP"). `sortedAlerts()` is fixed so escalated alerts rank above active in the left rail. Demo-user-001 path is fully local.

**Tech Stack:** React 18 + Zustand + Vitest + Testing Library; Supabase Postgres + Deno edge functions; ntfy.sh + Africa's Talking SMS + Resend email; Tailwind tactical theme already in place.

**Reference spec:** `docs/superpowers/specs/2026-05-16-escalation-workflow-design.md`

---

## Task 1: Database migration — `alert_escalations` table

**Files:**
- Create: `supabase/migrations/00006_alert_escalations.sql`

- [ ] **Step 1: Create the migration file**

Write `supabase/migrations/00006_alert_escalations.sql`:

```sql
-- ============================================================
-- TREMOR: Escalation workflow (P2 #16)
-- alert_escalations + RLS policies + status comment
-- ============================================================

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

ALTER TABLE public.alert_escalations ENABLE ROW LEVEL SECURITY;

-- SELECT: any authenticated user whose preferences include the alert's country
-- (matches alert_responses.responses_read pattern).
CREATE POLICY escalations_read ON public.alert_escalations
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.alerts a
    WHERE a.id = alert_id AND a.country = ANY(
      SELECT unnest(countries) FROM public.user_preferences WHERE user_id = auth.uid()
    )
  ));

-- INSERT: defence-in-depth only. The edge function writes with service role
-- and therefore bypasses this policy. This guards against future direct-client
-- inserts.
CREATE POLICY escalations_insert ON public.alert_escalations
  FOR INSERT WITH CHECK (escalated_by = auth.uid());

-- UPDATE: service role only (edge function patches notified_channels after dispatch).
CREATE POLICY escalations_service_update ON public.alert_escalations
  FOR UPDATE TO service_role USING (true) WITH CHECK (true);
```

- [ ] **Step 2: Apply migration locally and confirm**

If a local supabase stack is running:

```
cd C:\Users\emmao\tremor
supabase db reset
```

Otherwise apply against the remote project via the Supabase MCP `apply_migration` tool (name: `00006_alert_escalations`).

Expected: migration succeeds; `\d public.alert_escalations` shows the table with all six columns plus two indexes.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/00006_alert_escalations.sql
git commit -m "feat(db): add alert_escalations table for P2 #16 (governance audit trail)"
```

---

## Task 2: TypeScript types

**Files:**
- Modify: `dashboard/src/lib/types.ts:1-5` (add `EscalationPriority`); append `AlertEscalation` interface

- [ ] **Step 1: Add the types**

In `dashboard/src/lib/types.ts`, after `export type ResponseType = …;` add:

```ts
export type EscalationPriority = "standard" | "urgent";
```

At the end of the file (after `AlertOutcome`), append:

```ts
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

- [ ] **Step 2: Type-check passes**

Run:

```bash
cd C:\Users\emmao\tremor\dashboard && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add dashboard/src/lib/types.ts
git commit -m "feat(types): add EscalationPriority and AlertEscalation"
```

---

## Task 3: Extend `useAlertStore` with `escalationMap`

**Files:**
- Modify: `dashboard/src/stores/alertStore.ts`
- Test: `dashboard/src/stores/__tests__/alertStore.test.ts`

- [ ] **Step 1: Write the failing test**

In `dashboard/src/stores/__tests__/alertStore.test.ts`, add inside the existing `describe("alertStore", …)` block (after the last `it`):

```ts
  it("setEscalationData stores escalation by alert id", () => {
    const alert = makeAlert({});
    useAlertStore.getState().setAlerts([alert]);
    useAlertStore.getState().setEscalationData(alert.id, {
      escalationId: "esc-1",
      reason: "Beneficiary impact exceeds my authority",
      priority: "urgent",
      notified_channels: ["push", "sms", "email"],
      created_at: "2026-05-16T12:00:00Z",
    });

    const entry = useAlertStore.getState().escalationMap.get(alert.id);
    expect(entry?.escalationId).toBe("esc-1");
    expect(entry?.priority).toBe("urgent");
    expect(entry?.notified_channels).toEqual(["push", "sms", "email"]);
  });
```

Also extend the `beforeEach` reset so the new map starts empty:

```ts
  beforeEach(() => {
    useAlertStore.setState({
      alerts: [],
      selectedAlertId: null,
      escalationMap: new Map(),
    });
  });
```

- [ ] **Step 2: Run test to verify failure**

```bash
cd C:\Users\emmao\tremor\dashboard && npx vitest run src/stores/__tests__/alertStore.test.ts
```

Expected: FAIL — `setEscalationData` is not a function / `escalationMap` is undefined.

- [ ] **Step 3: Add `escalationMap` + `setEscalationData` to the store**

In `dashboard/src/stores/alertStore.ts`:

1. Add import at top:

```ts
import type { Alert, AlertStatus, EscalationPriority, NotificationChannel } from "@/lib/types";
```

2. Extend the `AlertState` interface (around line 11):

```ts
interface AlertState {
  alerts: Alert[];
  selectedAlertId: string | null;
  responseMap: Map<string, { responseId: string; response_type: string; created_at: string }>;
  outcomeMap: Map<string, { violence_outcome: string | null; response_complete_at: string | null }>;
  escalationMap: Map<string, {
    escalationId: string;
    reason: string;
    priority: EscalationPriority;
    notified_channels: NotificationChannel[];
    created_at: string;
  }>;
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: Alert) => void;
  selectAlert: (id: string | null) => void;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  setResponseData: (alertId: string, data: { responseId: string; response_type: string; created_at: string }) => void;
  setOutcomeData: (alertId: string, data: { violence_outcome: string | null; response_complete_at: string | null }) => void;
  setEscalationData: (alertId: string, data: {
    escalationId: string;
    reason: string;
    priority: EscalationPriority;
    notified_channels: NotificationChannel[];
    created_at: string;
  }) => void;
  sortedAlerts: () => Alert[];
}
```

3. Initialise the map in `create(...)` (after `outcomeMap: new Map(),`):

```ts
  escalationMap: new Map(),
```

4. Add the setter (after `setOutcomeData`):

```ts
  setEscalationData: (alertId, data) =>
    set((state) => {
      const next = new Map(state.escalationMap);
      next.set(alertId, data);
      return { escalationMap: next };
    }),
```

- [ ] **Step 4: Run test to verify pass**

```bash
cd C:\Users\emmao\tremor\dashboard && npx vitest run src/stores/__tests__/alertStore.test.ts
```

Expected: PASS — all 4 tests green (3 existing + 1 new).

- [ ] **Step 5: Commit**

```bash
git add dashboard/src/stores/alertStore.ts dashboard/src/stores/__tests__/alertStore.test.ts
git commit -m "feat(store): add escalationMap + setEscalationData to alertStore"
```

---

## Task 4: Fix `sortedAlerts()` — include `escalated`, rank above active

**Files:**
- Modify: `dashboard/src/stores/alertStore.ts:54-73` (sortedAlerts body)
- Test: `dashboard/src/stores/__tests__/alertStore.test.ts`

- [ ] **Step 1: Write the failing tests**

In `dashboard/src/stores/__tests__/alertStore.test.ts`, add two more tests inside the `describe` block:

```ts
  it("sortedAlerts() includes escalated alerts", () => {
    const alerts = [
      makeAlert({ status: "escalated", severity: "elevated" }),
      makeAlert({ status: "active", severity: "high" }),
      makeAlert({ status: "responded", severity: "critical" }),
    ];

    useAlertStore.getState().setAlerts(alerts);
    const sorted = useAlertStore.getState().sortedAlerts();

    expect(sorted.map((a) => a.status).sort()).toEqual(
      ["active", "escalated", "responded"].sort(),
    );
  });

  it("sortedAlerts() ranks escalated above active above responded", () => {
    const alerts = [
      makeAlert({ status: "responded", severity: "critical" }),
      makeAlert({ status: "active", severity: "watch" }),
      makeAlert({ status: "escalated", severity: "elevated" }),
    ];

    useAlertStore.getState().setAlerts(alerts);
    const sorted = useAlertStore.getState().sortedAlerts();

    expect(sorted.map((a) => a.status)).toEqual([
      "escalated",
      "active",
      "responded",
    ]);
  });
```

- [ ] **Step 2: Run tests — verify failure**

```bash
cd C:\Users\emmao\tremor\dashboard && npx vitest run src/stores/__tests__/alertStore.test.ts
```

Expected: both new tests FAIL (escalated alerts filtered out by current code).

- [ ] **Step 3: Replace `sortedAlerts()` body**

Replace the entire `sortedAlerts` function in `dashboard/src/stores/alertStore.ts` (lines 54-73) with:

```ts
  sortedAlerts: () => {
    const { alerts } = get();
    const now = Date.now();
    const STATUS_RANK: Record<string, number> = {
      escalated: 0,
      active: 1,
      responded: 2,
    };
    return [...alerts]
      .filter(
        (a) => a.status === "escalated" || a.status === "active" || a.status === "responded",
      )
      .sort((a, b) => {
        const aRank = STATUS_RANK[a.status] ?? 99;
        const bRank = STATUS_RANK[b.status] ?? 99;
        if (aRank !== bRank) return aRank - bRank;

        const aExpired = a.expires_at && new Date(a.expires_at).getTime() < now;
        const bExpired = b.expires_at && new Date(b.expires_at).getTime() < now;
        if (aExpired !== bExpired) return aExpired ? 1 : -1;

        return (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99);
      });
  },
```

- [ ] **Step 4: Run tests — verify pass**

```bash
cd C:\Users\emmao\tremor\dashboard && npx vitest run src/stores/__tests__/alertStore.test.ts
```

Expected: all 6 tests PASS (3 original + 1 from Task 3 + 2 new).

Also re-run the existing "filters out expired alerts and keeps active before responded" test — it should still pass because escalated isn't in that fixture and active still precedes responded.

- [ ] **Step 5: Commit**

```bash
git add dashboard/src/stores/alertStore.ts dashboard/src/stores/__tests__/alertStore.test.ts
git commit -m "fix(store): include escalated alerts in sortedAlerts, rank above active"
```

---

## Task 5: Client helper — `submitAlertEscalation`

**Files:**
- Modify: `dashboard/src/lib/auth.ts` (append at end)

- [ ] **Step 1: Add the import for `EscalationPriority`**

In `dashboard/src/lib/auth.ts:2`, extend the existing types import:

```ts
import type { User, UserPreferences, ResponseType, ProgrammePresence, EscalationPriority, NotificationChannel } from "./types";
```

- [ ] **Step 2: Append the helper function**

At the end of `dashboard/src/lib/auth.ts`, add:

```ts
export interface EscalationResult {
  escalation_id: string;
  notified_channels: NotificationChannel[];
}

export async function submitAlertEscalation(
  alertId: string,
  payload: { reason: string; priority: EscalationPriority },
): Promise<EscalationResult> {
  const { data, error } = await supabase.functions.invoke("escalate-alert", {
    body: { alert_id: alertId, ...payload },
  });
  if (error) throw error;
  return data as EscalationResult;
}
```

- [ ] **Step 3: Type-check passes**

```bash
cd C:\Users\emmao\tremor\dashboard && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/lib/auth.ts
git commit -m "feat(auth): add submitAlertEscalation client helper"
```

---

## Task 6: Edge function — `escalate-alert`

**Files:**
- Create: `supabase/functions/escalate-alert/index.ts`

- [ ] **Step 1: Create the function directory and file**

Create the directory if it does not exist, then write `supabase/functions/escalate-alert/index.ts`:

```ts
/**
 * TREMOR: Escalate Alert (P2 #16)
 * Operator -> leadership handoff. Inserts alert_escalations row,
 * flips alerts.status to 'escalated', fan-outs notifications to
 * the leadership roster (separate ntfy topic + SMS phone + email).
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const NTFY_ESCALATION_TOPIC = Deno.env.get("NTFY_ESCALATION_TOPIC") || "tremor-escalations-eo";
const AT_API_KEY = Deno.env.get("AT_API_KEY") || "";
const AT_USERNAME = Deno.env.get("AT_USERNAME") || "";
const AT_ESCALATION_PHONE = Deno.env.get("AT_ESCALATION_PHONE") || Deno.env.get("AT_ADMIN_PHONE") || "";
const AT_SENDER_ID = Deno.env.get("AT_SENDER_ID") || "TREMOR";
const ESCALATION_EMAIL = Deno.env.get("ESCALATION_EMAIL") || "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") || "";
const EMAIL_FROM = Deno.env.get("EMAIL_FROM") || "alerts@tremor.praxis.tools";

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method !== "POST") return jsonResponse({ ok: false, error: "method_not_allowed" }, 405);

  // Identify caller via their JWT (anon-key client + Authorization header).
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResponse({ ok: false, error: "unauthorized" }, 401);
  }
  const callerClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await callerClient.auth.getUser();
  if (userErr || !userData?.user) {
    return jsonResponse({ ok: false, error: "unauthorized" }, 401);
  }
  const escalatedBy = userData.user.id;

  // Parse + validate body.
  let body: { alert_id?: string; reason?: string; priority?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ ok: false, error: "invalid_json" }, 400);
  }
  const alertId = body.alert_id;
  const reason = (body.reason || "").trim();
  const priority = body.priority === "urgent" ? "urgent" : "standard";
  if (!alertId || reason.length < 1 || reason.length > 280) {
    return jsonResponse({ ok: false, error: "invalid_input" }, 400);
  }

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // 1. Fetch alert and reject if already terminal.
  const { data: alert, error: alertErr } = await admin
    .from("alerts")
    .select("*")
    .eq("id", alertId)
    .single();
  if (alertErr || !alert) {
    return jsonResponse({ ok: false, error: "alert_not_found" }, 404);
  }
  if (alert.status === "escalated" || alert.status === "retracted") {
    return jsonResponse({ ok: false, error: "alert_already_terminal", status: alert.status }, 409);
  }

  // 2. Insert escalation row.
  const { data: escalation, error: insErr } = await admin
    .from("alert_escalations")
    .insert({
      alert_id: alertId,
      escalated_by: escalatedBy,
      reason,
      priority,
      notified_channels: [],
    })
    .select()
    .single();
  if (insErr || !escalation) {
    return jsonResponse({ ok: false, error: "escalation_insert_failed", detail: insErr?.message }, 500);
  }

  // 3. Flip alert status.
  const { error: updErr } = await admin
    .from("alerts")
    .update({ status: "escalated" })
    .eq("id", alertId);
  if (updErr) {
    return jsonResponse({ ok: false, error: "alert_status_update_failed", detail: updErr.message }, 500);
  }

  // 4. Look up originator name for the notification body.
  const { data: originatorRow } = await admin
    .from("users")
    .select("name")
    .eq("id", escalatedBy)
    .single();
  const originatorName = originatorRow?.name || "Operator";

  // 5. Fan-out dispatch.
  const fired: string[] = [];
  const failures: Array<{ channel: string; error: string }> = [];

  // 5a. Push (ntfy.sh)
  try {
    const ntfyTitle = `TREMOR ESCALATION: ${alert.admin2}, ${alert.country}`;
    const ntfyBody = [
      `Priority: ${priority.toUpperCase()}`,
      `From: ${originatorName}`,
      `Reason: ${reason}`,
    ].join("\n");
    const dashboardUrl = "https://www.emmanuelneneodjidja.org/tremor-app";
    const ntfyResp = await fetch("https://ntfy.sh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: NTFY_ESCALATION_TOPIC,
        title: ntfyTitle,
        message: ntfyBody,
        priority: priority === "urgent" ? 5 : 4,
        tags: priority === "urgent" ? ["rotating_light", "warning"] : ["warning"],
        click: dashboardUrl,
        actions: [{ action: "view", label: "Open Dossier", url: dashboardUrl, clear: true }],
      }),
    });
    if (ntfyResp.ok) fired.push("push");
    else failures.push({ channel: "push", error: `ntfy: ${ntfyResp.status}` });
    await admin.from("notification_log").insert({
      alert_id: alertId,
      channel: "push",
      status: ntfyResp.ok ? "sent" : "failed",
      error_message: ntfyResp.ok ? null : `ntfy: ${ntfyResp.status}`,
    });
  } catch (e) {
    failures.push({ channel: "push", error: (e as Error).message });
  }

  // 5b. SMS (Africa's Talking) — only urgent OR critical severity.
  const smsAllowed = priority === "urgent" || alert.severity === "critical";
  if (smsAllowed && AT_API_KEY && AT_USERNAME && AT_ESCALATION_PHONE) {
    try {
      const smsBody = `TREMOR ESCALATION (${priority.toUpperCase()}): ${alert.admin2}, ${alert.country}. From ${originatorName}. ${reason}`.slice(0, 320);
      const smsResp = await fetch(
        "https://api.africastalking.com/version1/messaging",
        {
          method: "POST",
          headers: {
            apiKey: AT_API_KEY,
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
          body: new URLSearchParams({
            username: AT_USERNAME,
            to: AT_ESCALATION_PHONE,
            message: smsBody,
            from: AT_SENDER_ID,
          }),
        },
      );
      if (smsResp.ok) fired.push("sms");
      else failures.push({ channel: "sms", error: `AT SMS: ${smsResp.status}` });
      await admin.from("notification_log").insert({
        alert_id: alertId,
        channel: "sms",
        status: smsResp.ok ? "sent" : "failed",
        error_message: smsResp.ok ? null : `AT SMS: ${smsResp.status}`,
      });
    } catch (e) {
      failures.push({ channel: "sms", error: (e as Error).message });
    }
  }

  // 5c. Email (Resend)
  if (RESEND_API_KEY && ESCALATION_EMAIL) {
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: EMAIL_FROM,
          to: [ESCALATION_EMAIL],
          subject: `TREMOR ESCALATION (${priority.toUpperCase()}): ${alert.admin2}, ${alert.country}`,
          html: `<h2>TREMOR Escalation</h2>
<p><strong>District:</strong> ${alert.admin2}, ${alert.country}</p>
<p><strong>Priority:</strong> ${priority.toUpperCase()}</p>
<p><strong>From:</strong> ${originatorName}</p>
<p><strong>Reason:</strong> ${reason}</p>
<p>Log in to the dashboard to action this escalation.</p>`,
        }),
      });
      if (resp.ok) fired.push("email");
      else failures.push({ channel: "email", error: `Resend: ${resp.status}` });
      await admin.from("notification_log").insert({
        alert_id: alertId,
        channel: "email",
        status: resp.ok ? "sent" : "failed",
        error_message: resp.ok ? null : `Resend: ${resp.status}`,
      });
    } catch (e) {
      failures.push({ channel: "email", error: (e as Error).message });
    }
  }

  // 6. Patch the escalation row with the channels that succeeded.
  await admin
    .from("alert_escalations")
    .update({ notified_channels: fired })
    .eq("id", escalation.id);

  // 7. Audit log.
  await admin.from("audit_log").insert({
    user_id: escalatedBy,
    action: "alert_escalated",
    resource_type: "alert",
    resource_id: alertId,
    metadata: { priority, channels_fired: fired, channels_failed: failures.map((f) => f.channel) },
  });

  return jsonResponse({
    ok: true,
    escalation_id: escalation.id,
    alerts_status: "escalated",
    notified_channels: fired,
    failures,
  });
});
```

- [ ] **Step 2: Deploy the function**

If using the Supabase CLI:

```
supabase functions deploy escalate-alert --no-verify-jwt
```

(`--no-verify-jwt` because the function verifies the JWT itself with the anon-key client, exactly like `send-test-alert`.)

If deploying via the Supabase MCP, use `deploy_edge_function` with the file body.

Expected: function appears in the dashboard with status "Active".

- [ ] **Step 3: Smoke-test the function**

From a terminal (Windows PowerShell):

```powershell
$body = '{"alert_id":"<paste-real-active-alert-uuid>","reason":"smoke test","priority":"standard"}'
curl -X POST `
  "https://<project-ref>.supabase.co/functions/v1/escalate-alert" `
  -H "Authorization: Bearer <a-valid-user-jwt>" `
  -H "Content-Type: application/json" `
  -d $body
```

Expected: `{ "ok": true, "escalation_id": "...", "alerts_status": "escalated", "notified_channels": [...] }`. Verify in the DB that `alerts.status` is now `escalated` and an `alert_escalations` row exists. If you do not have a real alert UUID handy, mark this step as deferred-until-task-13 (full demo walkthrough) and move on — the function is exercised end-to-end there.

- [ ] **Step 4: Commit**

```bash
git add supabase/functions/escalate-alert/index.ts
git commit -m "feat(supabase): add escalate-alert edge function for P2 #16"
```

---

## Task 7: Hydrate `escalationMap` in `useAlerts`

**Files:**
- Modify: `dashboard/src/hooks/useAlerts.ts`

- [ ] **Step 1: Extend the alert-list query to include escalated**

In `dashboard/src/hooks/useAlerts.ts:48`, change:

```ts
.in("status", ["active", "responded"])
```

to:

```ts
.in("status", ["active", "responded", "escalated"])
```

- [ ] **Step 2: Add escalation hydration**

In `dashboard/src/hooks/useAlerts.ts`, modify the destructure on line 19 to pull `setEscalationData`:

```ts
const { setAlerts, addAlert, sortedAlerts, alerts: existingAlerts, setResponseData, setOutcomeData, setEscalationData } = useAlertStore();
```

Then, immediately after the existing `if (respondedIds.length > 0) { … }` block (around line 84, inside the `fetchAlerts` function), add:

```ts
        const escalatedIds = filtered.filter((a) => a.status === "escalated").map((a) => a.id);
        if (escalatedIds.length > 0) {
          const { data: escalations } = await supabase
            .from("alert_escalations")
            .select("id, alert_id, reason, priority, notified_channels, created_at")
            .in("alert_id", escalatedIds)
            .order("created_at", { ascending: false });
          if (escalations) {
            const seen = new Set<string>();
            for (const e of escalations) {
              if (seen.has(e.alert_id)) continue;  // keep most recent per alert
              seen.add(e.alert_id);
              setEscalationData(e.alert_id, {
                escalationId: e.id,
                reason: e.reason,
                priority: e.priority as "standard" | "urgent",
                notified_channels: e.notified_channels,
                created_at: e.created_at,
              });
            }
          }
        }
```

Also extend the dependency array at the bottom of the `useEffect` (around line 131) to include `setEscalationData`:

```ts
  }, [preferences?.countries, threshold, setAlerts, addAlert, setResponseData, setOutcomeData, setEscalationData]);
```

- [ ] **Step 3: Type-check passes**

```bash
cd C:\Users\emmao\tremor\dashboard && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/hooks/useAlerts.ts
git commit -m "feat(useAlerts): include escalated status + hydrate escalationMap"
```

---

## Task 8: i18n — EN and FR escalation strings

**Files:**
- Modify: `dashboard/src/i18n/en.json`
- Modify: `dashboard/src/i18n/fr.json`

- [ ] **Step 1: Add EN keys**

In `dashboard/src/i18n/en.json`:

1. In the `alert_card` block (after `"expired": "EXPIRED"` on line ~118), add a comma after the previous line and insert before the closing `}`:

```json
,
    "escalated": "ESCALATED"
```

2. In the `dossier` block, add (place near `recommended_actions`):

```json
    "respond_tab": "I CAN DECIDE",
    "escalate_tab": "ESCALATE TO LEADERSHIP",
```

3. After the `response` block closes (after the `"edit": "Edit"` line, before the `outcome` block), insert a new `escalation` block:

```json
  "escalation": {
    "title": "Escalate to Leadership",
    "reason_label": "Reason",
    "reason_placeholder": "Why does this need leadership review?",
    "reason_counter": "{{count}}/280",
    "priority_label": "Priority",
    "priority_standard": "STANDARD",
    "priority_urgent": "URGENT",
    "priority_caption": "Urgent fires SMS to leadership immediately.",
    "recipients_heading": "Recipients",
    "recipient_country_director": "Country Director",
    "recipient_security_lead": "Security Lead",
    "recipient_programme_director": "Programme Director",
    "recipients_via": "via push, SMS, email",
    "submit": "Escalate to Leadership",
    "confirm_title": "Confirm Escalation",
    "confirm_body": "Escalate {{district}}, {{country}} to leadership with priority {{priority}}? This cannot be undone from the dashboard.",
    "confirm_yes": "Escalate",
    "confirm_cancel": "Cancel",
    "summary_title": "Escalated",
    "summary_from": "From {{name}}",
    "summary_channels": "Channels fired: {{channels}}",
    "summary_failed": "Notification dispatch failed — verify recipients.",
    "toast_success": "Escalation dispatched. Channels: {{channels}}."
  },
```

4. In the `errors` block, add (after `outcome_failed`):

```json
    "escalation_failed": "Escalation could not be saved. Check your connection and try again.",
```

- [ ] **Step 2: Add FR keys**

In `dashboard/src/i18n/fr.json`, mirror the same structure with proper French translations (do **not** leave `[FR]` placeholders):

1. In `alert_card` (after `"expired"`), add:

```json
,
    "escalated": "ESCALADÉ"
```

2. In `dossier`, add:

```json
    "respond_tab": "JE DÉCIDE",
    "escalate_tab": "ESCALADER",
```

3. Add the new `escalation` block (place same position as in EN):

```json
  "escalation": {
    "title": "Escalader à la direction",
    "reason_label": "Motif",
    "reason_placeholder": "Pourquoi cette décision relève-t-elle de la direction ?",
    "reason_counter": "{{count}}/280",
    "priority_label": "Priorité",
    "priority_standard": "STANDARD",
    "priority_urgent": "URGENT",
    "priority_caption": "Urgent déclenche immédiatement un SMS à la direction.",
    "recipients_heading": "Destinataires",
    "recipient_country_director": "Directeur Pays",
    "recipient_security_lead": "Responsable Sécurité",
    "recipient_programme_director": "Directeur Programme",
    "recipients_via": "via push, SMS, e-mail",
    "submit": "Escalader à la direction",
    "confirm_title": "Confirmer l'escalade",
    "confirm_body": "Escalader {{district}}, {{country}} à la direction avec priorité {{priority}} ? Cette action est irréversible depuis le tableau de bord.",
    "confirm_yes": "Escalader",
    "confirm_cancel": "Annuler",
    "summary_title": "Escaladé",
    "summary_from": "De {{name}}",
    "summary_channels": "Canaux notifiés : {{channels}}",
    "summary_failed": "Échec de l'envoi des notifications — vérifier les destinataires.",
    "toast_success": "Escalade envoyée. Canaux : {{channels}}."
  },
```

4. In `errors`, add:

```json
    "escalation_failed": "L'escalade n'a pas pu être enregistrée. Vérifier la connexion et réessayer.",
```

- [ ] **Step 3: Validate JSON parses**

```bash
cd C:\Users\emmao\tremor\dashboard && node -e "JSON.parse(require('fs').readFileSync('src/i18n/en.json','utf8')); JSON.parse(require('fs').readFileSync('src/i18n/fr.json','utf8')); console.log('ok');"
```

Expected: `ok` (any JSON syntax error aborts with a clear message).

- [ ] **Step 4: Commit**

```bash
git add dashboard/src/i18n/en.json dashboard/src/i18n/fr.json
git commit -m "feat(i18n): add escalation namespace (EN + FR) for P2 #16"
```

---

## Task 9: `EscalationForm.tsx` — new component

**Files:**
- Create: `dashboard/src/components/EscalationForm.tsx`
- Create: `dashboard/src/components/__tests__/EscalationForm.test.tsx`

- [ ] **Step 1: Write the failing tests**

Create `dashboard/src/components/__tests__/EscalationForm.test.tsx`:

```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EscalationForm } from "@/components/EscalationForm";
import { useAlertStore } from "@/stores/alertStore";
import { useUserStore } from "@/stores/userStore";
import type { Alert } from "@/lib/types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (k: string, opts?: Record<string, unknown>) =>
      opts ? `${k}:${JSON.stringify(opts)}` : k,
  }),
}));

vi.mock("@/lib/auth", () => ({
  submitAlertEscalation: vi.fn(async () => ({
    escalation_id: "esc-1",
    notified_channels: ["push", "email"],
  })),
}));

function makeAlert(overrides: Partial<Alert> = {}): Alert {
  return {
    id: "a1",
    geo_key: "BF-Sahel-Soum",
    admin2: "Soum",
    admin1: "Sahel",
    country: "Burkina Faso",
    region: "Central Sahel",
    composite_types: 5,
    composite_types_list: [],
    baseline_multiplier: 4.2,
    surprise_score: 0.87,
    is_novel: true,
    severity: "critical",
    empirical_probability: 0.018,
    spillover_districts: [],
    detected_week: "2026-W19",
    detected_at: "2026-05-10T00:00:00Z",
    expires_at: "2026-05-24T00:00:00Z",
    status: "active",
    function_tag: "CONCURRENT",
    pipeline_run_id: null,
    created_at: "2026-05-10T00:00:00Z",
    ...overrides,
  };
}

describe("EscalationForm", () => {
  beforeEach(() => {
    useAlertStore.setState({ alerts: [], selectedAlertId: null, escalationMap: new Map() });
    useUserStore.setState({
      user: { id: "u1", email: "x@x", name: "Test", organisation: null, role: "programme_manager", onboarding_complete: true, is_active: true, created_at: "", updated_at: "" },
      preferences: null,
    } as never);
  });

  it("disables submit when reason is empty", () => {
    render(<EscalationForm alert={makeAlert()} />);
    const submit = screen.getByRole("button", { name: /escalation.submit/i });
    expect(submit).toBeDisabled();
  });

  it("enables submit once reason has 1+ chars", () => {
    render(<EscalationForm alert={makeAlert()} />);
    fireEvent.change(screen.getByPlaceholderText("escalation.reason_placeholder"), {
      target: { value: "Out of scope for me" },
    });
    expect(screen.getByRole("button", { name: /escalation.submit/i })).not.toBeDisabled();
  });

  it("submit opens confirmation modal", () => {
    render(<EscalationForm alert={makeAlert()} />);
    fireEvent.change(screen.getByPlaceholderText("escalation.reason_placeholder"), {
      target: { value: "Out of scope for me" },
    });
    fireEvent.click(screen.getByRole("button", { name: /escalation.submit/i }));
    expect(screen.getByText(/escalation.confirm_title/i)).toBeInTheDocument();
  });

  it("demo-user-001 path mutates store without network", async () => {
    useUserStore.setState({
      user: { id: "demo-user-001", email: "x", name: "Demo", organisation: null, role: "programme_manager", onboarding_complete: true, is_active: true, created_at: "", updated_at: "" },
      preferences: null,
    } as never);
    const alert = makeAlert();
    useAlertStore.setState({ alerts: [alert], selectedAlertId: null, escalationMap: new Map() });

    render(<EscalationForm alert={alert} />);
    fireEvent.change(screen.getByPlaceholderText("escalation.reason_placeholder"), {
      target: { value: "Demo escalation" },
    });
    fireEvent.click(screen.getByRole("button", { name: /escalation.submit/i }));
    fireEvent.click(screen.getByRole("button", { name: /escalation.confirm_yes/i }));

    await new Promise((r) => setTimeout(r, 0));
    expect(useAlertStore.getState().alerts[0].status).toBe("escalated");
    expect(useAlertStore.getState().escalationMap.get(alert.id)?.reason).toBe("Demo escalation");
  });
});
```

- [ ] **Step 2: Create directory and run test to verify failure**

```bash
mkdir -p C:\Users\emmao\tremor\dashboard\src\components\__tests__
cd C:\Users\emmao\tremor\dashboard && npx vitest run src/components/__tests__/EscalationForm.test.tsx
```

Expected: FAIL — `Cannot find module '@/components/EscalationForm'`.

- [ ] **Step 3: Implement the component**

Create `dashboard/src/components/EscalationForm.tsx`:

```tsx
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { submitAlertEscalation } from "@/lib/auth";
import type { Alert, EscalationPriority, NotificationChannel } from "@/lib/types";

interface Props {
  alert: Alert;
}

const MAX_REASON = 280;

export function EscalationForm({ alert }: Props) {
  const { t } = useTranslation();
  const { user } = useUserStore();
  const { updateAlertStatus, setEscalationData } = useAlertStore();

  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<EscalationPriority>("standard");
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const trimmed = reason.trim();
  const canSubmit = trimmed.length >= 1 && trimmed.length <= MAX_REASON && !saving;

  async function handleSubmit() {
    if (!user || !canSubmit) return;
    setShowConfirm(false);
    setSaving(true);
    setError(null);

    if (user.id === "demo-user-001") {
      const channels: NotificationChannel[] = ["push", "sms", "email"];
      updateAlertStatus(alert.id, "escalated");
      setEscalationData(alert.id, {
        escalationId: `demo-escalation-${alert.id}`,
        reason: trimmed,
        priority,
        notified_channels: channels,
        created_at: new Date().toISOString(),
      });
      setToast(t("escalation.toast_success", { channels: channels.join(", ") }));
      setTimeout(() => setToast(null), 4000);
      setSaving(false);
      return;
    }

    try {
      const result = await submitAlertEscalation(alert.id, { reason: trimmed, priority });
      updateAlertStatus(alert.id, "escalated");
      setEscalationData(alert.id, {
        escalationId: result.escalation_id,
        reason: trimmed,
        priority,
        notified_channels: result.notified_channels,
        created_at: new Date().toISOString(),
      });
      setToast(
        t("escalation.toast_success", { channels: result.notified_channels.join(", ") || "—" }),
      );
      setTimeout(() => setToast(null), 4000);
    } catch {
      setError(t("errors.escalation_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t-2 border-alert-elevated/30">
      {/* Confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[950] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowConfirm(false)} />
          <div className="relative z-10 hud-panel border border-white/10 p-6 max-w-sm w-full mx-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
              {t("escalation.confirm_title")}
            </h3>
            <p className="text-[12px] text-white/70 mb-6">
              {t("escalation.confirm_body", {
                district: alert.admin2,
                country: alert.country,
                priority: t(priority === "urgent" ? "escalation.priority_urgent" : "escalation.priority_standard"),
              })}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
              >
                {t("escalation.confirm_cancel")}
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-alert-elevated/20 border border-alert-elevated/40 text-alert-elevated hover:bg-alert-elevated/30 transition-colors"
              >
                {t("escalation.confirm_yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="mb-3 px-3 py-2 border border-alert-safe/30 bg-alert-safe/10">
          <p className="text-[10px] font-mono text-alert-safe">{toast}</p>
        </div>
      )}

      {/* Section header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-alert-elevated rounded-full" />
        <h3 className="text-xs font-mono font-bold uppercase tracking-[0.15em] text-white/70">
          {t("escalation.title")}
        </h3>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (canSubmit) setShowConfirm(true); }}
        className="space-y-4"
      >
        {/* Reason */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("escalation.reason_label")}
          </label>
          <div className="relative">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, MAX_REASON))}
              placeholder={t("escalation.reason_placeholder")}
              maxLength={MAX_REASON}
              className="w-full bg-transparent border border-white/10 px-3 py-2 pr-16 text-[11px] font-mono text-white/70 placeholder:text-white/15 focus:border-alert-elevated/40 focus:outline-none transition-colors"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-mono text-white/30">
              {t("escalation.reason_counter", { count: reason.length })}
            </span>
          </div>
        </div>

        {/* Priority */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("escalation.priority_label")}
          </label>
          <div className="grid grid-cols-2 gap-1">
            {(["standard", "urgent"] as const).map((p) => {
              const active = p === priority;
              const urgentActive = active && p === "urgent";
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
                    urgentActive
                      ? "bg-alert-elevated/20 border-alert-elevated/60 text-alert-elevated font-bold"
                      : active
                      ? "bg-white/20 border-white/60 text-white font-bold"
                      : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
                  }`}
                >
                  {p === "urgent" ? t("escalation.priority_urgent") : t("escalation.priority_standard")}
                </button>
              );
            })}
          </div>
          <p className="text-[9px] font-mono text-white/30 mt-1">{t("escalation.priority_caption")}</p>
        </div>

        {/* Recipients preview (static for demo) */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("escalation.recipients_heading")}
          </label>
          <ul className="space-y-1 text-[11px] font-mono text-white/60">
            <li>&rsaquo; {t("escalation.recipient_country_director")}</li>
            <li>&rsaquo; {t("escalation.recipient_security_lead")}</li>
            <li>&rsaquo; {t("escalation.recipient_programme_director")}</li>
          </ul>
          <p className="text-[9px] font-mono text-white/30 mt-1">{t("escalation.recipients_via")}</p>
        </div>

        {/* Error */}
        {error && (
          <div className="px-3 py-2 border border-alert-critical/30 bg-alert-critical-bg">
            <p className="text-[10px] font-mono text-alert-critical">{error}</p>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full py-3 text-[11px] font-mono font-bold uppercase tracking-widest bg-alert-elevated/20 border border-alert-elevated/40 text-alert-elevated hover:bg-alert-elevated/30 transition-colors disabled:opacity-40"
        >
          {saving ? t("common.loading") : t("escalation.submit")}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 4: Run tests to verify pass**

```bash
cd C:\Users\emmao\tremor\dashboard && npx vitest run src/components/__tests__/EscalationForm.test.tsx
```

Expected: all 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add dashboard/src/components/EscalationForm.tsx dashboard/src/components/__tests__/EscalationForm.test.tsx
git commit -m "feat(escalation): add EscalationForm component"
```

---

## Task 10: `EscalationSummary.tsx` — escalated-state card

**Files:**
- Create: `dashboard/src/components/EscalationSummary.tsx`

- [ ] **Step 1: Create the component**

Write `dashboard/src/components/EscalationSummary.tsx`:

```tsx
import { useTranslation } from "react-i18next";
import { useAlertStore } from "@/stores/alertStore";
import type { Alert } from "@/lib/types";

interface Props {
  alert: Alert;
}

export function EscalationSummary({ alert }: Props) {
  const { t } = useTranslation();
  const { escalationMap } = useAlertStore();
  const entry = escalationMap.get(alert.id);

  if (!entry) {
    return null;
  }

  const submittedAt = new Date(entry.created_at).toLocaleString();
  const channels = entry.notified_channels;
  const allFailed = channels.length === 0;

  return (
    <div className="mt-4 pt-4 border-t-2 border-alert-elevated/30">
      <div className="rounded-lg p-4 border border-alert-elevated/30 bg-alert-elevated/8">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-alert-elevated" />
          <span className="text-[10px] font-mono text-alert-elevated uppercase tracking-[0.2em] font-bold">
            {t("escalation.summary_title")}
          </span>
          {entry.priority === "urgent" && (
            <span className="text-[9px] font-mono text-alert-elevated bg-alert-elevated/20 border border-alert-elevated/40 px-1.5 py-0.5 uppercase tracking-widest font-bold">
              {t("escalation.priority_urgent")}
            </span>
          )}
        </div>
        <p className="text-[13px] font-sans text-white/80 mb-2">{entry.reason}</p>
        <p className="text-[9px] font-mono text-white/40 uppercase tracking-widest mb-2">
          {submittedAt}
        </p>
        {allFailed ? (
          <p className="text-[10px] font-mono text-alert-critical">
            {t("escalation.summary_failed")}
          </p>
        ) : (
          <p className="text-[10px] font-mono text-white/50">
            {t("escalation.summary_channels", { channels: channels.join(" · ").toUpperCase() })}
          </p>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type-check passes**

```bash
cd C:\Users\emmao\tremor\dashboard && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add dashboard/src/components/EscalationSummary.tsx
git commit -m "feat(escalation): add EscalationSummary card for escalated alerts"
```

---

## Task 11: Wire the two-tab control into `Dossier.tsx` Step 4

**Files:**
- Modify: `dashboard/src/components/Dossier.tsx`

- [ ] **Step 1: Add imports**

In `dashboard/src/components/Dossier.tsx`, replace the line:

```ts
import { ResponseForm } from "@/components/ResponseForm";
```

with:

```ts
import { useState } from "react";
import { ResponseForm } from "@/components/ResponseForm";
import { EscalationForm } from "@/components/EscalationForm";
import { EscalationSummary } from "@/components/EscalationSummary";
```

- [ ] **Step 2: Replace the Step 4 body**

In `Dossier.tsx` find the `{/* STEP 4: RESPOND */}` block (around line 289) and replace the contents of that block (from the comment through the closing `</div>` of step 4) with:

```tsx
          {/* STEP 4: RESPOND / ESCALATE */}
          <div className="relative pb-2">
            <div className={`absolute left-[-21px] top-0.5 w-[22px] h-[22px] rounded-full flex items-center justify-center ${
              alert.status === "escalated"
                ? "bg-alert-elevated/20 border border-alert-elevated/40"
                : alert.status === "responded"
                ? "bg-alert-responded/20 border border-alert-responded/40"
                : "bg-tactical-900 border border-alert-critical/40"
            }`}>
              <span className={`text-[9px] font-mono font-bold ${
                alert.status === "escalated"
                  ? "text-alert-elevated"
                  : alert.status === "responded"
                  ? "text-alert-responded"
                  : "text-alert-critical"
              }`}>4</span>
            </div>
            <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3">Respond</div>

            {alert.status === "escalated" ? (
              <EscalationSummary alert={alert} />
            ) : (
              <DossierActionTabs alert={alert} actions={actions} />
            )}
          </div>
```

Then, **outside** the `Dossier` component (at the bottom of the file, before its closing `}` of the export, or as a separate named function above it), add a small local component:

```tsx
function DossierActionTabs({ alert, actions }: { alert: Alert; actions: string[] }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<"respond" | "escalate">("respond");

  if (alert.status === "responded") {
    return <ResponseForm alert={alert} actions={actions} />;
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-1 mb-4">
        <button
          type="button"
          onClick={() => setTab("respond")}
          className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
            tab === "respond"
              ? "bg-white/20 border-white/60 text-white font-bold"
              : "bg-transparent border-white/8 text-white/30 hover:text-white/50"
          }`}
        >
          {t("dossier.respond_tab")}
        </button>
        <button
          type="button"
          onClick={() => setTab("escalate")}
          className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
            tab === "escalate"
              ? "bg-alert-elevated/20 border-alert-elevated/60 text-alert-elevated font-bold"
              : "bg-transparent border-white/8 text-white/30 hover:text-white/50"
          }`}
        >
          {t("dossier.escalate_tab")}
        </button>
      </div>
      {tab === "respond" ? (
        <ResponseForm alert={alert} actions={actions} />
      ) : (
        <EscalationForm alert={alert} />
      )}
    </div>
  );
}
```

`Alert` is already imported at the top of the file via the `import type { Alert, BriefingType } from "@/lib/types";` line — no extra import needed.

- [ ] **Step 3: Type-check passes**

```bash
cd C:\Users\emmao\tremor\dashboard && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 4: Visual smoke**

Start the dev server and click into a critical alert in demo mode:

```bash
cd C:\Users\emmao\tremor\dashboard && npm run dev
```

Open the localhost URL (5173 or 5174). Verify:
- Step 4 shows the two-tab control.
- Tab 1 (default) shows the existing response form unchanged.
- Tab 2 swaps to the escalation form.
- Filling the reason + submit + confirm produces the toast and swaps the dossier into the summary card view.

- [ ] **Step 5: Commit**

```bash
git add dashboard/src/components/Dossier.tsx
git commit -m "feat(dossier): two-tab respond/escalate control in Step 4"
```

---

## Task 12: `AlertCard.tsx` — escalated badge

**Files:**
- Modify: `dashboard/src/components/AlertCard.tsx:115-135`

- [ ] **Step 1: Replace the status indicator block**

In `dashboard/src/components/AlertCard.tsx` find the status indicator near line 115:

```tsx
      <div className="pl-2 mt-2 flex items-center space-x-2">
        {alert.status === "responded" ? (
          ...existing branches...
        ) : (
          ...existing branches...
        )}
      </div>
```

Replace the body with three branches (escalated first):

```tsx
      <div className="pl-2 mt-2 flex items-center space-x-2">
        {alert.status === "escalated" ? (
          <>
            <div className="w-2 h-2 rounded-full bg-alert-elevated" />
            <span className="text-[9px] font-mono text-alert-elevated uppercase">
              {t("alert_card.escalated")}
            </span>
          </>
        ) : alert.status === "responded" ? (
          <>
            <div className="w-2 h-2 rounded-full bg-alert-responded" />
            <span className="text-[9px] font-mono text-alert-responded uppercase">
              {t("alert_card.responded")}
            </span>
          </>
        ) : (
          <>
            <div className={`w-2 h-2 rounded-full ${
              trafficLight.color === "RED" ? "bg-alert-critical"
              : trafficLight.color === "AMBER" ? "bg-alert-elevated"
              : "bg-alert-safe"
            }`} />
            <span className="text-[9px] font-mono text-white/40 uppercase">
              {trafficLight.color === "RED" ? t("alert_card.condition_red") : trafficLight.color === "AMBER" ? t("alert_card.caution") : t("alert_card.nominal")}
            </span>
          </>
        )}
      </div>
```

- [ ] **Step 2: Type-check + lint**

```bash
cd C:\Users\emmao\tremor\dashboard && npx tsc --noEmit
```

Expected: zero errors.

- [ ] **Step 3: Commit**

```bash
git add dashboard/src/components/AlertCard.tsx
git commit -m "feat(AlertCard): show escalated status badge with amber dot"
```

---

## Task 13: Full demo-mode walkthrough + final verification

**Files:** none modified — verification + a final commit if any fix-ups are needed.

- [ ] **Step 1: Run the full test suite**

```bash
cd C:\Users\emmao\tremor\dashboard && npm run test:run
```

Expected: every test passes — alertStore (6 tests), EscalationForm (4 tests), plus the existing useTrafficLight test and any others.

- [ ] **Step 2: Production build succeeds**

```bash
cd C:\Users\emmao\tremor\dashboard && npm run build
```

Expected: TypeScript compile + Vite build both succeed with no errors.

- [ ] **Step 3: Demo-mode walkthrough in the browser**

```bash
cd C:\Users\emmao\tremor\dashboard && npm run dev
```

Open localhost, sign in via "Enter demo mode," then walk through:

1. Left rail shows active alerts sorted by severity. None are escalated yet.
2. Click into a CRITICAL alert. Dossier opens.
3. Scroll to Step 4. Two tabs visible: "I CAN DECIDE" (default) and "ESCALATE TO LEADERSHIP."
4. Click "ESCALATE TO LEADERSHIP." Reason field, priority toggle (STANDARD/URGENT), three recipient names visible.
5. Try to submit empty — submit button is disabled.
6. Type a reason (e.g., "Beneficiary impact exceeds my authority for unilateral programme pause"). Submit enables.
7. Pick URGENT. Click submit. Confirmation modal appears with the dynamic body text.
8. Click "Escalate" in the modal. Modal closes, toast appears with "Escalation dispatched. Channels: push, sms, email." Toast disappears after ~4s.
9. The dossier Step 4 swaps to the amber summary card showing the reason + timestamp + channels.
10. The AlertCard for this alert in the left rail now shows an amber "ESCALATED" badge.
11. The escalated alert is now ranked **above** other active alerts in the left rail.
12. Pick a different alert in the rail — its dossier is unaffected.
13. Navigate away and back — escalation state persists in the zustand session (page reload clears it, which is acceptable for demo).

If any step fails, debug and add the fix as additional commits within Task 13. Do not move on until all 13 walk-through checks pass.

- [ ] **Step 4: Push to origin (only after a clean walkthrough)**

```bash
git status                     # confirm clean tree
git log --oneline -15          # verify the 11 feature commits + 1 spec commit are stacked
git push origin main
```

Expected: push succeeds; CI workflow runs (dashboard build + tests). Verify CI green in GitHub before reporting done.

- [ ] **Step 5: Update project memory**

Update `C:\Users\emmao\.claude\projects\C--Users-emmao\memory\project_tremor_conference.md`: move P2 #16 from "remaining" to "shipped," note the migration name, summarize that escalation now has its own UI tab, summary card, and edge function. Update `MEMORY.md` index entry if needed.

---

## Self-Review

**Spec coverage check** (each section in `2026-05-16-escalation-workflow-design.md` → task):

| Spec section | Implementing task(s) |
|---|---|
| 2.1 `alert_escalations` table + RLS | Task 1 |
| 2.2 No new columns on `alerts` | Task 1 (no-op confirmed) |
| 2.3 TypeScript types | Task 2 |
| 3. `escalate-alert` edge function | Task 6 |
| 4. `submitAlertEscalation` client helper | Task 5 |
| 5.1 `sortedAlerts()` fix | Task 4 |
| 5.2 `escalationMap` | Task 3, hydration in Task 7 |
| 6.1 Two-tab dossier control | Task 11 |
| 6.2 `EscalationForm` | Task 9 |
| 6.3 Escalated summary card | Task 10 |
| 6.4 `AlertCard` escalated badge | Task 12 |
| 6.5 Toast | Task 9 (built into EscalationForm) |
| 7. i18n EN + FR | Task 8 |
| 8.1 alertStore unit tests | Tasks 3, 4 |
| 8.2 EscalationForm tests | Task 9 |
| 8.3 useAlerts hydration | Task 7 (no separate test; covered by walkthrough) |
| 8.4 Manual demo walkthrough | Task 13 |
| 9. Conference live-demo env vars | Task 6 step 3 + Task 13 |
| 10. Acceptance criteria | All tasks 1–13 |

All sections covered.

**Placeholder scan** — no TBDs, no "add error handling later" lines, no "similar to Task N" shortcuts. Each code step shows full code.

**Type consistency** — `EscalationPriority`, `AlertEscalation`, `EscalationResult`, `escalationMap`, `setEscalationData`, `submitAlertEscalation` names are stable across tasks 2, 3, 5, 6, 7, 9, 10.
