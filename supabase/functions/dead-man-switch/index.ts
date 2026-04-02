import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const AT_API_KEY = Deno.env.get("AT_API_KEY") || "";
const AT_USERNAME = Deno.env.get("AT_USERNAME") || "";
const AT_ADMIN_PHONE = Deno.env.get("AT_ADMIN_PHONE") || "";
const AT_SENDER_ID = Deno.env.get("AT_SENDER_ID") || "TREMOR";

serve(async (_req) => {
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

  // Get stale threshold from system_config
  const { data: configRow } = await supabase
    .from("system_config")
    .select("value")
    .eq("key", "pipeline_stale_days")
    .single();

  const staleDays = configRow ? Number(configRow.value) : 10;

  // Get most recent completed pipeline run
  const { data: lastRun } = await supabase
    .from("pipeline_runs")
    .select("completed_at")
    .not("completed_at", "is", null)
    .order("completed_at", { ascending: false })
    .limit(1)
    .single();

  if (!lastRun || !lastRun.completed_at) {
    await sendStalenessAlert(supabase, "never", staleDays);
    return new Response(
      JSON.stringify({ stale: true, last_run: "never" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  const lastRunDate = new Date(lastRun.completed_at);
  const daysSinceRun = Math.floor(
    (Date.now() - lastRunDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (daysSinceRun > staleDays) {
    await sendStalenessAlert(supabase, lastRun.completed_at, staleDays);
    return new Response(
      JSON.stringify({
        stale: true,
        last_run: lastRun.completed_at,
        days_since: daysSinceRun,
        threshold: staleDays,
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }

  return new Response(
    JSON.stringify({
      stale: false,
      last_run: lastRun.completed_at,
      days_since: daysSinceRun,
      threshold: staleDays,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );
});

async function sendStalenessAlert(
  supabase: ReturnType<typeof createClient>,
  lastRunDate: string,
  staleDays: number
): Promise<void> {
  const message = `TREMOR pipeline has not run since ${lastRunDate}. Threshold: ${staleDays} days. Investigate immediately.`;

  await supabase.from("audit_log").insert({
    action: "dead_man_switch_fired",
    resource_type: "pipeline",
    metadata: { last_run: lastRunDate, stale_days: staleDays },
  });

  if (!AT_API_KEY || !AT_USERNAME || !AT_ADMIN_PHONE) {
    console.error("Dead man's switch: AT credentials or admin phone not configured");
    return;
  }

  try {
    const resp = await fetch(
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

    if (!resp.ok) {
      console.error(`Dead man's switch SMS failed: ${resp.status}`);
    }
  } catch (e) {
    console.error(`Dead man's switch SMS error: ${(e as Error).message}`);
  }
}
