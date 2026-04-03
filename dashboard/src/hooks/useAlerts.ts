import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAlertStore } from "@/stores/alertStore";
import { useUserStore } from "@/stores/userStore";
import type { Alert } from "@/lib/types";

export function useAlerts() {
  const { setAlerts, addAlert, sortedAlerts } = useAlertStore();
  const { preferences } = useUserStore();

  useEffect(() => {
    if (!preferences?.countries.length) return;

    const fetchAlerts = async () => {
      const { data } = await supabase
        .from("alerts")
        .select("*")
        .eq("status", "active")
        .in("country", preferences.countries)
        .order("created_at", { ascending: false });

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
          if (preferences.countries.includes(alert.country)) {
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
          if (preferences.countries.includes(alert.country)) {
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
