import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { useTrafficLight } from "@/hooks/useTrafficLight";
import { useAudit } from "@/hooks/useAudit";
import { useAlertStore } from "@/stores/alertStore";
import { Navbar } from "@/components/Navbar";
import { TrafficLight } from "@/components/TrafficLight";
import { SurpriseIndicator } from "@/components/SurpriseIndicator";
import { DecisionBrief } from "@/components/DecisionBrief";
import type { Alert, SentinelObservation } from "@/lib/types";
import { ArrowLeft } from "lucide-react";

const SEVERITY_TEXT: Record<string, string> = {
  critical: "text-severity-critical",
  high: "text-severity-high",
  elevated: "text-severity-elevated",
  watch: "text-severity-watch",
};

export function AlertDetail() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const { log } = useAudit();
  const storeAlerts = useAlertStore((s) => s.alerts);

  const [alert, setAlert] = useState<Alert | null>(null);
  const [sentinelObs, setSentinelObs] = useState<SentinelObservation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    // Check store first (demo mode has alerts preloaded)
    const fromStore = storeAlerts.find((a) => a.id === id);
    if (fromStore) {
      setAlert(fromStore);
      setLoading(false);
      return;
    }

    const fetchAlert = async () => {
      const { data } = await supabase
        .from("alerts")
        .select("*")
        .eq("id", id)
        .single();

      if (data) {
        setAlert(data as Alert);

        log("alert_viewed", "alert", id);

        const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString();
        const { data: obs } = await supabase
          .from("sentinel_observations")
          .select("*")
          .eq("country", data.country)
          .eq("admin2", data.admin2)
          .gte("observed_at", since)
          .order("observed_at", { ascending: false })
          .limit(20);

        if (obs) setSentinelObs(obs as SentinelObservation[]);
      }

      setLoading(false);
    };

    fetchAlert();
  }, [id, log]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--tremor-bg)]">
        <Navbar />
        <div className="p-8 text-sm text-[var(--tremor-text-muted)]">
          {t("common.loading")}
        </div>
      </div>
    );
  }

  if (!alert) {
    return (
      <div className="min-h-screen bg-[var(--tremor-bg)]">
        <Navbar />
        <div className="p-8 text-sm text-severity-critical">
          {t("common.error")}
        </div>
      </div>
    );
  }

  return <AlertDetailContent alert={alert} sentinelObs={sentinelObs} />;
}

function AlertDetailContent({
  alert,
  sentinelObs,
}: {
  alert: Alert;
  sentinelObs: SentinelObservation[];
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const trafficLight = useTrafficLight(alert);

  const expiresDate = alert.expires_at
    ? new Date(alert.expires_at).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  return (
    <div className="min-h-screen bg-[var(--tremor-bg)]">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-1.5 text-xs text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
        >
          <ArrowLeft size={14} />
          {t("alert_detail.back")}
        </button>

        {/* Header */}
        <div className="space-y-1">
          <h1 className="font-serif text-xl text-[var(--tremor-text)]">
            {alert.admin2}, {alert.country}
          </h1>
          {alert.admin1 && (
            <p className="text-sm text-[var(--tremor-text-muted)]">
              {alert.admin1}
            </p>
          )}
        </div>

        {/* Your assessment (traffic light) */}
        <div className="p-4 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel">
          <p className="text-xs text-[var(--tremor-text-muted)] mb-2">
            {t("alert_detail.your_assessment")}
          </p>
          <div className="flex items-center gap-3">
            <TrafficLight color={trafficLight.color} size="lg" />
            <div>
              <span className="text-sm font-medium text-[var(--tremor-text)]">
                {trafficLight.color}
              </span>
              <p className="text-xs text-[var(--tremor-text-muted)]">
                {t(`alert_detail.${trafficLight.color.toLowerCase()}_note`)}
              </p>
            </div>
          </div>
        </div>

        {/* Decision brief */}
        <div>
          <h2 className="text-sm font-medium text-[var(--tremor-text)] mb-2">
            {t("alert_detail.decision_brief")}
          </h2>
          <DecisionBrief functionTag={alert.function_tag} />
        </div>

        {/* Metrics grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Event types */}
          <div className="p-4 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel">
            <p className="text-xs text-[var(--tremor-text-muted)] mb-1">
              {t("alert_detail.event_types")}
            </p>
            <p className="text-sm font-mono text-[var(--tremor-text)]">
              {alert.composite_types}
            </p>
            <div className="mt-2 space-y-0.5">
              {alert.composite_types_list.map((type) => (
                <p key={type} className="text-[11px] text-[var(--tremor-text-muted)]">
                  {type}
                </p>
              ))}
            </div>
          </div>

          {/* Severity + surprise */}
          <div className="p-4 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel">
            <p className="text-xs text-[var(--tremor-text-muted)] mb-1">
              {t("dashboard.severity")}
            </p>
            <p className={`text-sm font-mono font-medium ${SEVERITY_TEXT[alert.severity] || ""}`}>
              {t(`threshold.${alert.severity}`)}
            </p>

            {alert.surprise_score !== null && (
              <div className="mt-3">
                <p className="text-xs text-[var(--tremor-text-muted)] mb-1">
                  {t("dashboard.surprise")}
                </p>
                <SurpriseIndicator score={alert.surprise_score} isNovel={alert.is_novel} />
              </div>
            )}

            {alert.baseline_multiplier !== null && (
              <div className="mt-3">
                <p className="text-xs text-[var(--tremor-text-muted)] mb-1">
                  {t("alert_detail.baseline")}
                </p>
                <p className="text-sm font-mono text-[var(--tremor-text)]">
                  {alert.baseline_multiplier.toFixed(1)}x
                </p>
              </div>
            )}
          </div>

          {/* Calibration */}
          <div className="p-4 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel">
            <p className="text-xs text-[var(--tremor-text-muted)] mb-1">
              {t("alert_detail.calibration")}
            </p>
            {alert.empirical_probability !== null ? (
              <p className="text-sm font-mono text-[var(--tremor-text)]">
                {(alert.empirical_probability * 100).toFixed(1)}%
              </p>
            ) : (
              <p className="text-xs text-tremor-gold">
                {t("alert_detail.calibration_missing")}
              </p>
            )}
          </div>

          {/* Spillover */}
          {alert.spillover_districts.length > 0 && (
            <div className="p-4 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel">
              <p className="text-xs text-[var(--tremor-text-muted)] mb-1">
                {t("alert_detail.spillover_title")}
              </p>
              <div className="space-y-0.5">
                {alert.spillover_districts.map((d) => (
                  <p key={`${d.country}-${d.admin2}`} className="text-[11px] text-[var(--tremor-text)]">
                    {d.admin2}, {d.country}
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sentinel observations */}
        {sentinelObs.length > 0 && (
          <div>
            <h2 className="text-sm font-medium text-[var(--tremor-text)] mb-2">
              {t("alert_detail.sentinel_title")}
            </h2>
            <div className="space-y-1">
              {sentinelObs.map((obs) => (
                <div
                  key={obs.id}
                  className="flex items-center justify-between px-3 py-2 bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-tremor-cool" />
                    <span className="text-xs text-[var(--tremor-text)]">
                      {obs.observation_type.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span className="text-[10px] text-[var(--tremor-text-muted)]">
                    {new Date(obs.observed_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Expiry */}
        {expiresDate && (
          <p className="text-xs text-[var(--tremor-text-muted)]">
            {t("alert_detail.expires", { date: expiresDate })}
          </p>
        )}
      </div>
    </div>
  );
}
