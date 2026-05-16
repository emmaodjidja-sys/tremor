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

  const { error: updErr } = await admin
    .from("alerts")
    .update({ status: "escalated" })
    .eq("id", alertId);
  if (updErr) {
    return jsonResponse({ ok: false, error: "alert_status_update_failed", detail: updErr.message }, 500);
  }

  const { data: originatorRow } = await admin
    .from("users")
    .select("name")
    .eq("id", escalatedBy)
    .single();
  const originatorName = originatorRow?.name || "Operator";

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

  await admin
    .from("alert_escalations")
    .update({ notified_channels: fired })
    .eq("id", escalation.id);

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
