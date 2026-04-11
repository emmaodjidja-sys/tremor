import { useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAlertStore } from "@/stores/alertStore";
import { useUserStore } from "@/stores/userStore";
import type { Alert } from "@/lib/types";

export function useAlerts() {
  const { setAlerts, addAlert, sortedAlerts, alerts: existingAlerts } = useAlertStore();
  const { preferences, user } = useUserStore();
  const demoAlertsRef = useRef<Alert[] | null>(null);

  // Capture the full demo alert set on first load so we can re-filter
  // without losing alerts that were temporarily deselected.
  if (user?.id === "demo-user-001" && existingAlerts.length > 0 && !demoAlertsRef.current) {
    demoAlertsRef.current = existingAlerts;
  }

  useEffect(() => {
    if (user?.id === "demo-user-001") {
      const source = demoAlertsRef.current ?? existingAlerts;
      if (source.length > 0 && preferences?.countries?.length) {
        const filtered = source.filter((a) =>
          preferences.countries.includes(a.country),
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
      if (data) setAlerts(data as Alert[]);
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
          if (!preferences?.countries?.length || preferences.countries.includes(alert.country)) {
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
          if (!preferences?.countries?.length || preferences.countries.includes(alert.country)) {
            addAlert(alert);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [preferences?.countries, setAlerts, addAlert]);

  return { alerts: sortedAlerts() };
}
