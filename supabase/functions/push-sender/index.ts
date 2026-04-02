import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

interface PushPayload {
  user_id: string;
  alert: {
    id: string;
    admin2: string;
    country: string;
    severity: string;
    composite_types: number;
  };
  trafficLight: {
    color: string;
    note: string;
  };
}

serve(async (req) => {
  // Only accept calls from other Edge Functions (service role)
  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.includes(SUPABASE_SERVICE_KEY)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const payload: PushPayload = await req.json();
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // Fetch active push subscriptions for this user
  const { data: subscriptions } = await supabase
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth_key")
    .eq("user_id", payload.user_id)
    .eq("is_active", true);

  if (!subscriptions || subscriptions.length === 0) {
    return new Response(
      JSON.stringify({ ok: true, sent: 0, reason: "no_subscriptions" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  const notificationData = {
    title: `TREMOR ${payload.alert.severity.toUpperCase()}: ${payload.alert.admin2}`,
    body: `${payload.trafficLight.color} — ${payload.alert.composite_types} event types in ${payload.alert.admin2}, ${payload.alert.country}. ${payload.trafficLight.note}`,
    icon: "/icons/tremor-192.png",
    badge: "/icons/tremor-badge.png",
    vibrate:
      payload.alert.severity === "critical"
        ? [200, 100, 200, 100, 400]
        : [200, 100, 200],
    tag: `tremor-alert-${payload.alert.id}`,
    renotify: true,
    requireInteraction: payload.alert.severity === "critical",
    data: { url: `/alert/${payload.alert.id}` },
    severity: payload.alert.severity,
    alert_id: payload.alert.id,
  };

  let sent = 0;
  let failed = 0;

  for (const sub of subscriptions) {
    try {
      const resp = await fetch(sub.endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          TTL: "86400",
        },
        body: JSON.stringify(notificationData),
      });

      if (resp.status === 410) {
        // Subscription expired — mark inactive
        await supabase
          .from("push_subscriptions")
          .update({ is_active: false })
          .eq("id", sub.id);
        failed++;
      } else if (resp.ok || resp.status === 201) {
        sent++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  return new Response(
    JSON.stringify({ ok: true, sent, failed }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
});
