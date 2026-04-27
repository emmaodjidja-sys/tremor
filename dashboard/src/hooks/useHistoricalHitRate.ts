import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useUserStore } from "@/stores/userStore";
import { DEMO_HISTORICAL_HITRATE } from "@/lib/demoHistoricalAlerts";
import type { Alert, Severity } from "@/lib/types";

export interface HitRate {
  materialised: number;
  resolved: number;
  severity: Severity;
}

interface State {
  hitRate: HitRate | null;
  loading: boolean;
  error: boolean;
}

const RESOLVED_OUTCOMES = new Set(["materialised", "did_not_materialise"]);

export function useHistoricalHitRate(alert: Alert): State {
  const user = useUserStore((s) => s.user);
  const [state, setState] = useState<State>({
    hitRate: null,
    loading: true,
    error: false,
  });

  useEffect(() => {
    let cancelled = false;

    if (user?.id === "demo-user-001") {
      const data = DEMO_HISTORICAL_HITRATE[alert.severity];
      setState({
        hitRate: {
          materialised: data.materialised,
          resolved: data.resolved,
          severity: alert.severity,
        },
        loading: false,
        error: false,
      });
      return;
    }

    setState({ hitRate: null, loading: true, error: false });

    (async () => {
      const { data, error } = await supabase
        .from("alerts")
        .select(`id, severity, detected_at, alert_responses (violence_outcome)`)
        .eq("severity", alert.severity)
        .lt("detected_at", alert.detected_at)
        .neq("id", alert.id);

      if (cancelled) return;
      if (error || !data) {
        setState({ hitRate: null, loading: false, error: true });
        return;
      }

      let resolved = 0;
      let materialised = 0;
      for (const row of data as Array<{
        alert_responses: Array<{ violence_outcome: string | null }> | null;
      }>) {
        const responses = row.alert_responses ?? [];
        const outcome = responses
          .map((r) => r.violence_outcome)
          .find((o) => o && RESOLVED_OUTCOMES.has(o));
        if (!outcome) continue;
        resolved++;
        if (outcome === "materialised") materialised++;
      }

      setState({
        hitRate: { materialised, resolved, severity: alert.severity },
        loading: false,
        error: false,
      });
    })();

    return () => {
      cancelled = true;
    };
  }, [alert.id, alert.severity, alert.detected_at, user?.id]);

  return state;
}
