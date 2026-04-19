/**
 * TREMOR: Send Test Alert with Phone Notification
 * Inserts alert into database + sends push notification via ntfy.sh
 * (no API key, no account needed — just install ntfy app and subscribe)
 *
 * Also sends SMS via Africa's Talking if credentials are configured.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const AT_API_KEY = Deno.env.get("AT_API_KEY") || "";
const AT_USERNAME = Deno.env.get("AT_USERNAME") || "";
const AT_ADMIN_PHONE = Deno.env.get("AT_ADMIN_PHONE") || "";
const AT_SENDER_ID = Deno.env.get("AT_SENDER_ID") || "TREMOR";
const NTFY_TOPIC = Deno.env.get("NTFY_TOPIC") || "tremor-alerts-eo";

serve(async (req) => {
  let alertOverrides: Record<string, unknown> = {};
  try {
    alertOverrides = await req.json();
  } catch {
    // No body — use defaults
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  const alertData = {
    geo_key: alertOverrides.geo_key || "BF-Sahel-Soum",
    admin2: alertOverrides.admin2 || "Soum",
    admin1: alertOverrides.admin1 || "Sahel",
    country: alertOverrides.country || "Burkina Faso",
    region: alertOverrides.region || "Central Sahel",
    composite_types: alertOverrides.composite_types || 5,
    composite_types_list: alertOverrides.composite_types_list || [
      "Armed clash", "Attack", "Remote explosive/landmine/IED",
      "Abduction/forced disappearance", "Looting/property destruction",
    ],
    baseline_multiplier: alertOverrides.baseline_multiplier || 4.2,
    surprise_score: alertOverrides.surprise_score || 0.87,
    is_novel: alertOverrides.is_novel ?? true,
    severity: alertOverrides.severity || "critical",
    empirical_probability: alertOverrides.empirical_probability || 0.018,
    spillover_districts: alertOverrides.spillover_districts || [],
    detected_week: alertOverrides.detected_week || currentISOWeek(),
    status: "active",
    function_tag: alertOverrides.function_tag || "CONCURRENT",
    expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
  };

  // 1. Insert alert
  const { data: alert, error: insertError } = await supabase
    .from("alerts")
    .insert(alertData)
    .select()
    .single();

  if (insertError) {
    return jsonResponse({ ok: false, error: insertError.message }, 500);
  }

  const results: Record<string, unknown> = {
    alert_id: alert.id,
    alert_inserted: true,
  };

  // 2. Send push notification via ntfy.sh (no account needed)
  try {
    const severity = (alert.severity as string).toUpperCase();
    const title = `TREMOR ${severity}: ${alert.admin2}, ${alert.country}`;
    const body = [
      `${alert.composite_types} event types converging`,
      `Baseline: ${alert.baseline_multiplier}x`,
      `Action required. Open dashboard for full situation brief.`,
    ].join("\n");

    const priority = severity === "CRITICAL" ? "5" : severity === "HIGH" ? "4" : "3";
    const tags = severity === "CRITICAL" ? "rotating_light,warning" : "warning";

    const dashboardUrl = "https://www.emmanuelneneodjidja.org/tremor-app";

    const ntfyResp = await fetch("https://ntfy.sh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: NTFY_TOPIC,
        title,
        message: body,
        priority: Number(priority),
        tags: tags.split(","),
        click: dashboardUrl,
        actions: [
          { action: "view", label: "Open Dashboard", url: dashboardUrl, clear: true },
        ],
      }),
    });

    results.ntfy_sent = ntfyResp.ok;
    results.ntfy_topic = NTFY_TOPIC;

    await supabase.from("notification_log").insert({
      alert_id: alert.id,
      channel: "push",
      status: ntfyResp.ok ? "sent" : "failed",
      error_message: ntfyResp.ok ? null : `ntfy: ${ntfyResp.status}`,
    });
  } catch (e) {
    results.ntfy_sent = false;
    results.ntfy_error = (e as Error).message;
  }

  // 3. Also send SMS via Africa's Talking if configured
  if (AT_API_KEY && AT_USERNAME && AT_ADMIN_PHONE) {
    const message = [
      `TREMOR ${(alert.severity as string).toUpperCase()} ALERT`,
      `${alert.admin2}, ${alert.country}`,
      `${alert.composite_types} event types converging`,
      `Baseline: ${alert.baseline_multiplier}x`,
      `Action required. Open dashboard for full brief.`,
    ].join(" | ");

    try {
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
            to: AT_ADMIN_PHONE,
            message,
            from: AT_SENDER_ID,
          }),
        }
      );

      const smsBody = await smsResp.json();
      results.sms_sent = smsResp.ok;
      results.sms_response = smsBody;
    } catch (e) {
      results.sms_sent = false;
      results.sms_error = (e as Error).message;
    }
  }

  // 4. Audit log
  await supabase.from("audit_log").insert({
    action: "test_alert_sent",
    resource_type: "alert",
    resource_id: alert.id,
    metadata: { ntfy_sent: results.ntfy_sent, ntfy_topic: NTFY_TOPIC },
  });

  return jsonResponse({ ok: true, ...results });
});

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function currentISOWeek(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}
