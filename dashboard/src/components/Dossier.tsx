import { useTranslation } from "react-i18next";
import type { Alert, BriefingType } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";
import { useUserStore } from "@/stores/userStore";
import { ResponseForm } from "@/components/ResponseForm";

interface Props {
  alert: Alert;
}

export function Dossier({ alert }: Props) {
  const { t } = useTranslation();
  const trafficLight = useTrafficLight(alert);
  const { preferences } = useUserStore();
  const briefingType: BriefingType = preferences?.briefing_type ?? "programme";

  const isCritical = alert.severity === "critical";
  const isHigh = alert.severity === "high";
  const severityColor = isCritical ? "alert-critical" : isHigh ? "alert-elevated" : "alert-elevated";

  const conditionLabel = trafficLight.color === "RED"
    ? t("dossier.condition_red")
    : trafficLight.color === "AMBER"
    ? t("dossier.condition_amber")
    : t("dossier.condition_green");

  const conditionColor = trafficLight.color === "RED"
    ? "text-alert-critical"
    : trafficLight.color === "AMBER"
    ? "text-alert-elevated"
    : "text-alert-safe";

  const dotGlow = trafficLight.color === "RED"
    ? "bg-alert-critical"
    : trafficLight.color === "AMBER"
    ? "bg-alert-elevated"
    : "bg-alert-safe";

  const expiresDate = alert.expires_at
    ? new Date(alert.expires_at).toLocaleDateString("en-US", { day: "numeric", month: "short" }).toUpperCase()
    : null;

  const detectedDate = new Date(alert.detected_at).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).toUpperCase();

  const functionTag = alert.function_tag || "CONCURRENT";
  const tagColor = functionTag === "STRATEGIC" ? "text-alert-critical" : functionTag === "CONCURRENT" ? "text-alert-elevated" : "text-alert-safe";

  const actionKey = `${functionTag}_${briefingType}`;
  const actionsMap: Record<string, string[]> = {
    // Programme briefing (field operations focus)
    STRATEGIC_programme: [t("dossier.action_strategic_1"), t("dossier.action_strategic_2"), t("dossier.action_strategic_3")],
    CONCURRENT_programme: [t("dossier.action_concurrent_1"), t("dossier.action_concurrent_2"), t("dossier.action_concurrent_3")],
    PROSPECTIVE_programme: [t("dossier.action_prospective_1"), t("dossier.action_prospective_2"), t("dossier.action_prospective_3")],
    // Security briefing (force protection focus)
    STRATEGIC_security: [t("dossier.sec_strategic_1"), t("dossier.sec_strategic_2"), t("dossier.sec_strategic_3")],
    CONCURRENT_security: [t("dossier.sec_concurrent_1"), t("dossier.sec_concurrent_2"), t("dossier.sec_concurrent_3")],
    PROSPECTIVE_security: [t("dossier.sec_prospective_1"), t("dossier.sec_prospective_2"), t("dossier.sec_prospective_3")],
    // Executive briefing (leadership decision focus)
    STRATEGIC_executive: [t("dossier.exec_strategic_1"), t("dossier.exec_strategic_2"), t("dossier.exec_strategic_3")],
    CONCURRENT_executive: [t("dossier.exec_concurrent_1"), t("dossier.exec_concurrent_2"), t("dossier.exec_concurrent_3")],
    PROSPECTIVE_executive: [t("dossier.exec_prospective_1"), t("dossier.exec_prospective_2"), t("dossier.exec_prospective_3")],
  };
  const actions = actionsMap[actionKey] ?? actionsMap[`${functionTag}_programme`]!;

  const meaningsMap: Record<string, string> = {
    STRATEGIC_programme: t("dossier.meaning_strategic"),
    CONCURRENT_programme: t("dossier.meaning_concurrent"),
    PROSPECTIVE_programme: t("dossier.meaning_prospective"),
    STRATEGIC_security: t("dossier.sec_meaning_strategic"),
    CONCURRENT_security: t("dossier.sec_meaning_concurrent"),
    PROSPECTIVE_security: t("dossier.sec_meaning_prospective"),
    STRATEGIC_executive: t("dossier.exec_meaning_strategic"),
    CONCURRENT_executive: t("dossier.exec_meaning_concurrent"),
    PROSPECTIVE_executive: t("dossier.exec_meaning_prospective"),
  };
  const meaning = meaningsMap[actionKey] ?? meaningsMap[`${functionTag}_programme`]!;

  return (
    <aside className="w-[450px] hud-panel rounded-lg flex flex-col border border-white/5">
      {/* Header */}
      <div className="p-5 border-b border-white/5">
        <div className="flex justify-between items-end mb-2">
          <div>
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-[0.3em] mb-1">
              {t("dossier.target_dossier")}
            </div>
            <h1 className="text-2xl font-black tracking-tight">
              {alert.admin2.toUpperCase()}{" "}
              <span className="text-white/30 font-light">
                {alert.admin1 ? alert.admin1.toUpperCase() : alert.country.toUpperCase()}
              </span>
            </h1>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-mono text-white/40">{detectedDate}</div>
            {expiresDate && (
              <div className={`text-[10px] font-mono text-${severityColor}`}>{t("dossier.expires")} {expiresDate}</div>
            )}
          </div>
        </div>
        {/* Data freshness + geo coordinates */}
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/5">
          <div className="flex items-center space-x-3 text-[9px] font-mono text-white/30">
            <span>{t("dossier.geo")} {alert.geo_key}</span>
          </div>
          <div className="flex items-center space-x-2 text-[9px] font-mono">
            <span className="text-alert-safe">
              <i className="fas fa-database mr-1" />
              {t("dossier.intel_fresh")} {Math.max(0, Math.floor((Date.now() - new Date(alert.detected_at).getTime()) / (1000 * 60 * 60)))}h
            </span>
          </div>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Assessment panel */}
        <div
          className="rounded-lg p-4 relative overflow-hidden"
          style={{
            border: `1px solid ${trafficLight.color === "RED" ? "rgba(255,42,42,0.25)" : trafficLight.color === "AMBER" ? "rgba(245,158,11,0.25)" : "rgba(16,185,129,0.25)"}`,
            background: trafficLight.color === "RED" ? "rgba(255,42,42,0.06)" : trafficLight.color === "AMBER" ? "rgba(245,158,11,0.06)" : "rgba(16,185,129,0.06)",
          }}
        >
          <div className="absolute right-[-20px] top-[-20px] opacity-10">
            <i className="fas fa-triangle-exclamation text-[80px]" style={{ color: trafficLight.color === "RED" ? "#ff2a2a" : trafficLight.color === "AMBER" ? "#f59e0b" : "#10b981" }} />
          </div>
          <div className="relative z-10">
            <div className={`text-[10px] font-mono uppercase tracking-widest mb-2 ${conditionColor}`}>
              {t("dossier.system_assessment")}
            </div>
            <div className="flex items-center space-x-3 mb-2">
              <div className={`w-3 h-3 rounded-full ${dotGlow}`} />
              <h2 className={`text-2xl font-black tracking-widest uppercase ${conditionColor}`}>
                {conditionLabel}
              </h2>
            </div>
            <p className="text-sm text-white/80 font-medium">
              {t(`alert_detail.${trafficLight.color.toLowerCase()}_note`)}
            </p>
          </div>
        </div>

        {/* Decision Brief */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <i className="fas fa-bolt text-white/30 text-xs" />
            <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
              {t("dossier.decision_brief")} {functionTag} // {briefingType.toUpperCase()}
            </h3>
          </div>
          <div className="bg-tactical-800 border border-white/10 rounded-lg p-4">
            <div className={`text-[10px] font-mono mb-1 uppercase tracking-widest ${tagColor}`}>
              {t("dossier.operational_meaning")}
            </div>
            <p className="text-white font-medium text-lg mb-4">{meaning}</p>

            <div className="text-[10px] font-mono text-white/40 mb-2 uppercase tracking-widest border-t border-white/10 pt-4">
              {t("dossier.recommended_actions")}
            </div>
            <ul className="space-y-2 text-sm text-white/80">
              {actions.map((action, i) => (
                <li key={i} className="flex items-start">
                  <span className="text-alert-critical mr-2">&rsaquo;</span> {action}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Telemetry Data */}
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <i className="fas fa-chart-line text-white/30 text-xs" />
            <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
              {t("dossier.telemetry_data")}
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-tactical-800 border border-white/5 rounded p-3">
              <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.co_occurring_types")}</div>
              <div className="text-3xl font-black font-mono">{alert.composite_types}</div>
              <div className="mt-2 text-[9px] text-white/40 font-mono leading-tight uppercase">
                {alert.composite_types_list.map((type, i) => (
                  <span key={i}>{type}{i < alert.composite_types_list.length - 1 ? <br /> : ""}</span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="bg-tactical-800 border border-white/5 rounded p-3" style={isCritical ? { borderColor: "rgba(255,42,42,0.2)" } : {}}>
                <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.baseline_multiplier")}</div>
                <div className={`text-3xl font-black font-mono ${isCritical ? "text-alert-critical" : ""}`}>
                  {alert.baseline_multiplier !== null ? alert.baseline_multiplier.toFixed(1) : "--"}
                  <span className={`text-lg ${isCritical ? "text-alert-critical/50" : "text-white/30"}`}>x</span>
                </div>
                {/* Visual bar: normal range vs current */}
                {alert.baseline_multiplier !== null && (
                  <div className="mt-2 relative h-2 bg-white/5 rounded-sm overflow-hidden">
                    <div className="absolute left-0 top-0 h-full bg-white/10" style={{ width: `${Math.min(100 / alert.baseline_multiplier * 100, 100)}%` }} />
                    <div className="absolute left-0 top-0 h-full rounded-sm" style={{
                      width: `${Math.min(alert.baseline_multiplier / 6 * 100, 100)}%`,
                      backgroundColor: isCritical ? "#ff2a2a" : alert.baseline_multiplier > 3 ? "#f59e0b" : "#10b981",
                      opacity: 0.8,
                    }} />
                    <div className="absolute top-0 h-full w-px bg-white/40" style={{ left: `${100 / 6 * 100}%` }} title="1x baseline" />
                  </div>
                )}
              </div>
              <div className="bg-tactical-800 border border-white/5 rounded p-3 flex justify-between items-center">
                <div>
                  <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.probability")}</div>
                  <div className="text-xl font-black font-mono">
                    {alert.empirical_probability !== null ? `${(alert.empirical_probability * 100).toFixed(1)}%` : "--"}
                  </div>
                </div>
                {alert.surprise_score !== null && (
                  <div className="text-right">
                    <div className="text-[10px] font-mono text-white/40 uppercase mb-1">{t("dossier.surprise")}</div>
                    <div className={`text-xs font-black font-mono px-1 rounded border ${
                      alert.is_novel
                        ? "bg-alert-elevated/20 text-alert-elevated border-alert-elevated/30"
                        : "text-white/60 border-white/20"
                    }`}>
                      {alert.surprise_score.toFixed(2)}{alert.is_novel ? ` ${t("alert_card.novel")}` : ""}
                    </div>
                    {alert.surprise_score !== null && (
                      <div className="text-[9px] font-mono text-white/40 mt-1">
                        {alert.surprise_score >= 0.8
                          ? t("dossier.surprise_high")
                          : alert.surprise_score >= 0.6
                          ? t("dossier.surprise_medium")
                          : t("dossier.surprise_low")}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Spillover Vectors */}
        {alert.spillover_districts.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">{t("dossier.spillover_vectors")}</h3>
            <div className="flex space-x-2">
              {alert.spillover_districts.map((d) => (
                <div
                  key={`${d.country}-${d.admin2}`}
                  className="flex-1 bg-tactical-800 border border-alert-elevated/30 rounded p-2 flex justify-between items-center"
                >
                  <span className="text-[10px] font-mono uppercase text-white/70">
                    <i className="fas fa-location-crosshairs text-alert-elevated mr-1" />
                    {d.admin2}
                  </span>
                  <span className="text-[10px] font-mono text-white/40">W={d.transport_cost.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Response form (L3) */}
        <ResponseForm alert={alert} actions={actions} />

        {/* Data source attribution */}
        <div className="mt-4 pt-3 border-t border-white/5">
          <p className="text-[9px] font-mono text-white/25 leading-relaxed">
            Source: ACLED (Armed Conflict Location &amp; Event Data). Co-occurrence detection via TREMOR L1 pipeline.
            Baseline period: rolling 52-week window. Methodology: event-type co-occurrence with Bonferroni-corrected significance thresholds.
          </p>
        </div>
      </div>
    </aside>
  );
}
