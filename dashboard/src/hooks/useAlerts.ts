import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAlertStore } from "@/stores/alertStore";
import { useUserStore } from "@/stores/userStore";
import type { Alert } from "@/lib/types";

export function useAlerts() {
  const { setAlerts, addAlert, sortedAlerts, alerts: existingAlerts } = useAlertStore();
  const { preferences, user } = useUserStore();

  useEffect(() => {
    // Skip fetch if demo mode (alerts already loaded in store)
    if (user?.id === "demo-user-001" && existingAlerts.length > 0) return;

    const fetchAlerts = async () => {
      let query = supabase
        .from("alerts")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      // Filter by country if preferences exist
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
