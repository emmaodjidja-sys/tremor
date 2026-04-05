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
import { ArrowLeft, Clock, MapPin, Activity, BarChart3 } from "lucide-react";

const SEVERITY_TEXT: Record<string, string> = {
  critical: "text-severity-critical",
  high: "text-severity-high",
  elevated: "text-severity-elevated",
  watch: "text-severity-watch",
};

const SEVERITY_BG: Record<string, string> = {
  critical: "bg-severity-critical/10",
  high: "bg-severity-high/10",
  elevated: "bg-severity-elevated/10",
  watch: "bg-severity-watch/10",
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
  }, [id, log, storeAlerts]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--tremor-bg)]">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <span className="text-[11px] font-mono text-[var(--tremor-text-muted)]">
            {t("common.loading")}
          </span>
        </div>
      </div>
    );
  }

  if (!alert) {
    return (
      <div className="min-h-screen bg-[var(--tremor-bg)]">
        <Navbar />
        <div className="flex items-center justify-center h-64">
          <span className="text-[11px] font-mono text-severity-critical">
            {t("common.error")}
          </span>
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

  const detectedDate = new Date(alert.detected_at).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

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

      <div className="max-w-2xl mx-auto px-6 py-8">
        {/* Back */}
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-1.5 text-[11px] text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150 mb-8"
        >
          <ArrowLeft size={12} />
          {t("alert_detail.back")}
        </button>

        {/* Header block */}
        <div className="mb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl text-[var(--tremor-text)] leading-tight">
                {alert.admin2}
              </h1>
              <div className="flex items-center gap-2 mt-1.5">
                <MapPin size={11} className="text-[var(--tremor-text-muted)]" />
                <span className="text-[12px] text-[var(--tremor-text-muted)]">
                  {alert.admin1 ? `${alert.admin1}, ` : ""}{alert.country}
                  {alert.region && <span className="text-[var(--tremor-border)]"> / {alert.region}</span>}
                </span>
              </div>
            </div>
            <span className={`inline-flex px-2 py-1 text-[10px] font-mono font-medium uppercase tracking-wider ${SEVERITY_BG[alert.severity]} ${SEVERITY_TEXT[alert.severity]}`}>
              {t(`threshold.${alert.severity}`)}
            </span>
          </div>

          {/* Detection meta */}
          <div className="flex items-center gap-4 mt-4 pt-4 border-t border-[var(--tremor-border)]">
            <div className="flex items-center gap-1.5">
              <Clock size={11} className="text-[var(--tremor-text-muted)]" />
              <span className="text-[11px] text-[var(--tremor-text-muted)]">{detectedDate}</span>
            </div>
            <span className="text-[11px] font-mono text-[var(--tremor-text-muted)]">{alert.detected_week}</span>
            {expiresDate && (
              <span className="text-[10px] text-[var(--tremor-text-muted)]">
                Expires {expiresDate}
              </span>
            )}
          </div>
        </div>

        {/* Your assessment — the most important element */}
        <div className="mb-8 p-5 border border-[var(--tremor-border)] bg-[var(--tremor-bg-alt)]">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
              {t("alert_detail.your_assessment")}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <TrafficLight color={trafficLight.color} size="lg" />
            <div className="flex-1">
              <span className={`text-lg font-mono font-medium ${
                trafficLight.color === "GREEN" ? "text-traffic-green" :
                trafficLight.color === "AMBER" ? "text-traffic-amber" :
                "text-traffic-red"
              }`}>
                {trafficLight.color}
              </span>
              <p className="text-[12px] text-[var(--tremor-text-muted)] mt-0.5 leading-relaxed">
                {t(`alert_detail.${trafficLight.color.toLowerCase()}_note`)}
              </p>
            </div>
          </div>
        </div>

        {/* Decision brief */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-3">
            <Activity size={12} className="text-[var(--tremor-text-muted)]" />
            <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
              {t("alert_detail.decision_brief")}
            </span>
          </div>
          <DecisionBrief functionTag={alert.function_tag} />
        </div>

        {/* Situation data */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 size={12} className="text-[var(--tremor-text-muted)]" />
            <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
              {t("alert_detail.situation_data")}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-px bg-[var(--tremor-border)]">
            {/* Composite types */}
            <div className="p-4 bg-[var(--tremor-bg)]">
              <p className="text-[10px] text-[var(--tremor-text-muted)] mb-2">{t("alert_detail.co_occurring_types")}</p>
              <p className="text-xl font-mono font-medium text-[var(--tremor-text)]">
                {alert.composite_types}
              </p>
              <div className="mt-3 space-y-1">
                {alert.composite_types_list.map((type) => (
                  <p key={type} className="text-[10px] text-[var(--tremor-text-muted)] leading-tight">
                    {type}
                  </p>
                ))}
              </div>
            </div>

            {/* Baseline + surprise */}
            <div className="p-4 bg-[var(--tremor-bg)]">
              <p className="text-[10px] text-[var(--tremor-text-muted)] mb-2">{t("alert_detail.baseline")}</p>
              {alert.baseline_multiplier !== null ? (
                <p className="text-xl font-mono font-medium text-[var(--tremor-text)]">
                  {alert.baseline_multiplier.toFixed(1)}<span className="text-sm text-[var(--tremor-text-muted)]">x</span>
                </p>
              ) : (
                <p className="text-sm font-mono text-[var(--tremor-text-muted)]">--</p>
              )}
              {alert.surprise_score !== null && (
                <div className="mt-4">
                  <p className="text-[10px] text-[var(--tremor-text-muted)] mb-1">{t("dashboard.surprise")}</p>
                  <SurpriseIndicator score={alert.surprise_score} isNovel={alert.is_novel} />
                </div>
              )}
            </div>

            {/* Calibration */}
            <div className="p-4 bg-[var(--tremor-bg)]">
              <p className="text-[10px] text-[var(--tremor-text-muted)] mb-2">{t("alert_detail.calibration")}</p>
              {alert.empirical_probability !== null ? (
                <p className="text-xl font-mono font-medium text-[var(--tremor-text)]">
                  {(alert.empirical_probability * 100).toFixed(1)}<span className="text-sm text-[var(--tremor-text-muted)]">%</span>
                </p>
              ) : (
                <p className="text-[11px] text-tremor-gold">{t("alert_detail.calibration_missing")}</p>
              )}
            </div>
          </div>
        </div>

        {/* Spillover */}
        {alert.spillover_districts.length > 0 && (
          <div className="mb-8">
            <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
              {t("alert_detail.spillover_title")}
            </span>
            <div className="mt-3 flex flex-wrap gap-2">
              {alert.spillover_districts.map((d) => (
                <div
                  key={`${d.country}-${d.admin2}`}
                  className="flex items-center gap-2 px-3 py-1.5 border border-tremor-gold/20 bg-tremor-gold/5"
                >
                  <MapPin size={10} className="text-tremor-gold" />
                  <span className="text-[11px] text-[var(--tremor-text)]">
                    {d.admin2}, {d.country}
                  </span>
                  <span className="text-[9px] font-mono text-[var(--tremor-text-muted)]">
                    W={d.transport_cost.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sentinel observations */}
        {sentinelObs.length > 0 && (
          <div className="mb-8">
            <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
              {t("alert_detail.sentinel_title")} ({sentinelObs.length})
            </span>
            <div className="mt-3 space-y-px">
              {sentinelObs.map((obs) => (
                <div
                  key={obs.id}
                  className="flex items-center justify-between px-3 py-2 bg-[var(--tremor-bg-alt)]"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-tremor-cool" />
                    <span className="text-[11px] text-[var(--tremor-text)]">
                      {obs.observation_type.replace(/_/g, " ")}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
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
      </div>
    </div>
  );
}
