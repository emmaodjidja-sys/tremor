import { useEffect, useRef } from "react";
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
  const { setAlerts, addAlert, sortedAlerts, alerts: existingAlerts } = useAlertStore();
  const { preferences, user } = useUserStore();
  const demoAlertsRef = useRef<Alert[] | null>(null);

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
      return;
    }

    const fetchAlerts = async () => {
      let query = supabase
        .from("alerts")
        .select("*")
        .eq("status", "active")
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
      }
    };

    fetchAlerts();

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
  }, [preferences?.countries, threshold, setAlerts, addAlert]);

  return { alerts: sortedAlerts() };
}
