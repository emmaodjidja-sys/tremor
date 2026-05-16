import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAlertStore } from "@/stores/alertStore";
import { useUserStore } from "@/stores/userStore";
import type { Alert, Severity } from "@/lib/types";

const SEVERITY_RANK: Record<Severity, number> = {
  watch: 0,
  elevated: 1,
  high: 2,
  critical: 3,
};

function meetsThreshold(alert: Alert, threshold: Severity): boolean {
  return SEVERITY_RANK[alert.severity] >= SEVERITY_RANK[threshold];
}

export function useAlerts() {
  const { setAlerts, addAlert, sortedAlerts, alerts: existingAlerts, setResponseData, setOutcomeData, setEscalationData } = useAlertStore();
  const { preferences, user } = useUserStore();
  const demoAlertsRef = useRef<Alert[] | null>(null);
  const [loading, setLoading] = useState(true);

  if (user?.id === "demo-user-001" && existingAlerts.length > 0 && !demoAlertsRef.current) {
    demoAlertsRef.current = existingAlerts;
  }

  const threshold = preferences?.severity_threshold ?? "watch";

  useEffect(() => {
    if (user?.id === "demo-user-001") {
      const source = demoAlertsRef.current ?? existingAlerts;
      if (source.length > 0 && preferences?.countries?.length) {
        const filtered = source.filter(
          (a) =>
            preferences.countries.includes(a.country) &&
            meetsThreshold(a, threshold),
        );
        setAlerts(filtered);
      }
      setLoading(false);
      return;
    }

    setLoading(true);
    const fetchAlerts = async () => {
      let query = supabase
        .from("alerts")
        .select("*")
        .in("status", ["active", "responded", "escalated"])
        .order("created_at", { ascending: false });

      if (preferences?.countries?.length) {
        query = query.in("country", preferences.countries);
      }

      const { data } = await query;
      if (data) {
        const filtered = (data as Alert[]).filter((a) =>
          meetsThreshold(a, threshold),
        );
        setAlerts(filtered);

        // Fetch response data for responded alerts
        const respondedIds = filtered.filter((a) => a.status === "responded").map((a) => a.id);
        if (respondedIds.length > 0) {
          const { data: responses } = await supabase
            .from("alert_responses")
            .select("id, alert_id, response_type, violence_outcome, response_complete_at, created_at")
            .in("alert_id", respondedIds);
          if (responses) {
            for (const r of responses) {
              setResponseData(r.alert_id, {
                responseId: r.id,
                response_type: r.response_type,
                created_at: r.created_at,
              });
              setOutcomeData(r.alert_id, {
                violence_outcome: r.violence_outcome,
                response_complete_at: r.response_complete_at,
              });
            }
          }
        }

        // Fetch escalation data for escalated alerts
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
              if (seen.has(e.alert_id)) continue;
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
      }
    };

    fetchAlerts().finally(() => setLoading(false));

    const channel = supabase
      .channel("alerts-realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "alerts",
        },
        (payload) => {
          const alert = payload.new as Alert;
          if (
            meetsThreshold(alert, threshold) &&
            (!preferences?.countries?.length || preferences.countries.includes(alert.country))
          ) {
            addAlert(alert);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "alerts",
        },
        (payload) => {
          const alert = payload.new as Alert;
          if (
            meetsThreshold(alert, threshold) &&
            (!preferences?.countries?.length || preferences.countries.includes(alert.country))
          ) {
            addAlert(alert);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [preferences?.countries, threshold, setAlerts, addAlert, setResponseData, setOutcomeData, setEscalationData]);

  return { alerts: sortedAlerts(), loading };
}
