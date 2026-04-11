import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const WEBHOOK_SECRET = Deno.env.get("WEBHOOK_SECRET")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const AT_API_KEY = Deno.env.get("AT_API_KEY") || "";
const AT_USERNAME = Deno.env.get("AT_USERNAME") || "";
const AT_ADMIN_PHONE = Deno.env.get("AT_ADMIN_PHONE") || "";
const AT_SENDER_ID = Deno.env.get("AT_SENDER_ID") || "TREMOR";

// M15: Rate limiting — max 20 alerts per hour
const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 60 * 1000;

async function verifyHMAC(body: string, signature: string): Promise<boolean> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(WEBHOOK_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const sigHex = signature.replace("sha256=", "");
  const sigBytes = new Uint8Array(
    sigHex.match(/.{2}/g)!.map((b) => parseInt(b, 16))
  );
  return crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    new TextEncoder().encode(body)
  );
}

function computeTrafficLight(
  empiricalProb: number | null,
  riskTolerance: number,
  fieldStaff: number
): { color: string; note: string } {
  // M19: If calibration data not yet available, default to AMBER
  if (empiricalProb === null || empiricalProb === undefined) {
    return {
      color: "AMBER",
      note: "Calibration data not yet available. Showing default assessment.",
    };
  }

  const expectedIncidents = empiricalProb * fieldStaff * 5; // 5 working days
  if (expectedIncidents < riskTolerance) {
    return { color: "GREEN", note: "Estimated risk within stated tolerance." };
  }
  if (expectedIncidents < riskTolerance * 2) {
    return { color: "AMBER", note: "Estimated risk exceeds threshold. Review posture." };
  }
  return { color: "RED", note: "Risk substantially exceeds threshold. Consider pausing." };
}

function severityMeetsThreshold(
  alertSev: string,
  userThreshold: string
): boolean {
  const order = ["watch", "elevated", "high", "critical"];
  return order.indexOf(alertSev) >= order.indexOf(userThreshold);
}

async function sendEmail(
  userEmail: string,
  alert: Record<string, unknown>,
  trafficLight: { color: string; note: string }
): Promise<{ ok: boolean; error?: string }> {
  const resendKey = Deno.env.get("RESEND_API_KEY");
  const emailFrom = Deno.env.get("EMAIL_FROM") || "alerts@tremor.praxis.tools";
  if (!resendKey) return { ok: false, error: "RESEND_API_KEY not set" };

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [userEmail],
        subject: `TREMOR ${(alert.severity as string).toUpperCase()}: ${alert.admin2}, ${alert.country}`,
        html: `<h2>TREMOR Alert: ${alert.admin2}, ${alert.country}</h2>
<p><strong>Severity:</strong> ${(alert.severity as string).toUpperCase()}</p>
<p><strong>Your assessment:</strong> <span style="color:${
          trafficLight.color === "GREEN"
            ? "#22c55e"
            : trafficLight.color === "AMBER"
            ? "#f59e0b"
            : "#ef4444"
        }">${trafficLight.color}</span></p>
<p>${trafficLight.note}</p>
<p><strong>Composite types:</strong> ${alert.composite_types} (${(alert.composite_types_list as string[]).join(", ")})</p>
<p>Log in to the dashboard for the full decision brief.</p>`,
      }),
    });
    return { ok: resp.ok, error: resp.ok ? undefined : `Resend: ${resp.status}` };
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
}

serve(async (req) => {
  const body = await req.text();
  const sig = req.headers.get("X-Tremor-Signature") || "";

  // SECURITY: Verify HMAC before processing
  if (!(await verifyHMAC(body, sig))) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // M15: Rate limiting
  const windowStart = new Date(Date.now() - RATE_WINDOW_MS).toISOString();
  const { count } = await supabase
    .from("alerts")
    .select("id", { count: "exact", head: true })
    .gte("created_at", windowStart);

  if (count !== null && count >= RATE_LIMIT) {
    await supabase.from("audit_log").insert({
      action: "webhook_rate_limited",
      resource_type: "alert",
      metadata: { count, window_ms: RATE_WINDOW_MS },
    });
    return new Response("Rate limit exceeded", { status: 429 });
  }

  const alertData = JSON.parse(body);

  // M6: Set expires_at to 14 days after detection
  alertData.expires_at = new Date(
    Date.now() + 14 * 24 * 60 * 60 * 1000
  ).toISOString();

  // 1. Insert alert
  const { data: alert, error } = await supabase
    .from("alerts")
    .insert(alertData)
    .select()
    .single();

  if (error) {
    return new Response(JSON.stringify(error), { status: 500 });
  }

  // 2. Find users who should be notified
  const { data: users } = await supabase
    .from("user_preferences")
    .select(
      "user_id, countries, severity_threshold, notification_channels, risk_tolerance, field_staff_per_district"
    )
    .filter("countries", "cs", `{${alert.country}}`);

  // 3. Process each user
  for (const user of users || []) {
    if (!severityMeetsThreshold(alert.severity, user.severity_threshold)) {
      continue;
    }

    const trafficLight = computeTrafficLight(
      alert.empirical_probability,
      user.risk_tolerance,
      user.field_staff_per_district
    );

    // Get user email for email notifications
    const { data: userData } = await supabase
      .from("users")
      .select("email")
      .eq("id", user.user_id)
      .single();

    const channels = user.notification_channels || ["email"];
    const dispatches: Array<{
      channel: string;
      promise: Promise<{ ok: boolean; error?: string }>;
    }> = [];

    // Realtime broadcast (always, for dashboard live updates)
    dispatches.push({
      channel: "realtime",
      promise: supabase
        .channel("alerts")
        .send({
          type: "broadcast",
          event: "new_alert",
          payload: { alert, trafficLight },
        })
        .then(() => ({ ok: true }))
        .catch((e: Error) => ({ ok: false, error: e.message })),
    });

    // Email
    if (channels.includes("email") && userData?.email) {
      dispatches.push({
        channel: "email",
        promise: sendEmail(userData.email, alert, trafficLight),
      });
    }

    // SMS (CRITICAL only) — via Africa's Talking
    if (alert.severity === "critical" && AT_API_KEY && AT_USERNAME && AT_ADMIN_PHONE) {
      const smsMessage = `TREMOR CRITICAL: ${alert.admin2}, ${alert.country}. ${alert.composite_types} event types converging. Assessment: ${trafficLight.color}. ${trafficLight.note}`;
      dispatches.push({
        channel: "sms",
        promise: fetch("https://api.africastalking.com/version1/messaging", {
          method: "POST",
          headers: {
            apiKey: AT_API_KEY,
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json",
          },
          body: new URLSearchParams({
            username: AT_USERNAME,
            to: AT_ADMIN_PHONE,
            message: smsMessage,
            from: AT_SENDER_ID,
          }),
        })
          .then((r) => ({ ok: r.ok, error: r.ok ? undefined : `AT SMS: ${r.status}` }))
          .catch((e: Error) => ({ ok: false, error: e.message })),
      });
    }

    // Push notification
    if (channels.includes("push")) {
      dispatches.push({
        channel: "push",
        promise: fetch(`${SUPABASE_URL}/functions/v1/push-sender`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user_id: user.user_id,
            alert,
            trafficLight,
          }),
        })
          .then((r) => ({
            ok: r.ok,
            error: r.ok ? undefined : `Push: ${r.status}`,
          }))
          .catch((e: Error) => ({ ok: false, error: e.message })),
      });
    }

    // 4. Wait for all dispatches and log outcomes
    const results = await Promise.allSettled(
      dispatches.map((d) => d.promise)
    );

    for (let i = 0; i < dispatches.length; i++) {
      const result = results[i];
      const channel = dispatches[i].channel;
      const outcome =
        result.status === "fulfilled"
          ? result.value
          : { ok: false, error: (result.reason as Error)?.message };

      await supabase.from("notification_log").insert({
        alert_id: alert.id,
        user_id: user.user_id,
        channel,
        status: outcome.ok ? "sent" : "failed",
        error_message: outcome.error || null,
      });
    }
  }

  // 5. Audit log
  await supabase.from("audit_log").insert({
    action: "alert_created",
    resource_type: "alert",
    resource_id: alert.id,
    metadata: {
      severity: alert.severity,
      country: alert.country,
      admin2: alert.admin2,
      users_notified: (users || []).length,
    },
  });

  return new Response(
    JSON.stringify({ ok: true, alert_id: alert.id }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }
  );
});
