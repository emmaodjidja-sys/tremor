import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Alert, BriefingType } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";
import { useUserStore } from "@/stores/userStore";
import { ResponseForm } from "@/components/ResponseForm";
import { EscalationForm } from "@/components/EscalationForm";
import { EscalationSummary } from "@/components/EscalationSummary";
import { ProgrammeExposure } from "@/components/ProgrammeExposure";
import { HistoricalHitRate } from "@/components/HistoricalHitRate";

interface Props {
  alert: Alert;
}

function timeRemaining(expiresAt: string | null): { label: string; urgent: boolean; expired: boolean } {
  if (!expiresAt) return { label: "", urgent: false, expired: false };
  const now = Date.now();
  const exp = new Date(expiresAt).getTime();
  const daysLeft = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "EXPIRED", urgent: true, expired: true };
  if (daysLeft <= 3) return { label: `${daysLeft}d left`, urgent: true, expired: false };
  return { label: `${daysLeft}d left`, urgent: false, expired: false };
}

export function Dossier({ alert }: Props) {
  const { t } = useTranslation();
  const trafficLight = useTrafficLight(alert);
  const { preferences } = useUserStore();
  const briefingType: BriefingType = preferences?.briefing_type ?? "programme";

  const isCritical = alert.severity === "critical";
  const severityColor = isCritical ? "alert-critical" : "alert-elevated";

  const expiry = timeRemaining(alert.expires_at);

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
    <aside className={`w-[400px] xl:w-[450px] hud-panel rounded-lg flex flex-col border border-white/5 ${expiry.expired ? "opacity-70" : ""}`}>
      {/* Header */}
      <div className="p-5 border-b border-white/8">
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
            {expiry.label && (
              <div className={`text-[10px] font-mono font-bold ${expiry.expired || expiry.urgent ? "text-alert-critical" : `text-${severityColor}`}`}>
                {expiry.label}
              </div>
            )}
          </div>
        </div>
        {/* Data freshness + geo coordinates */}
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/8">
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

      {/* Scrollable content — 4-step staged flow */}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="relative pl-8">
          {/* Connecting vertical line */}
          <div className="absolute left-[11px] top-2 bottom-0 w-px bg-white/8" />

          {/* STEP 1: SITUATION */}
          <div className="relative pb-6">
            <div className="absolute left-[-21px] top-0.5 w-[22px] h-[22px] rounded-full bg-tactical-900 border border-white/20 flex items-center justify-center">
              <span className="text-[9px] font-mono font-bold text-white/60">1</span>
            </div>
            <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3">Situation</div>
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
                  <div className="text-[9px] font-mono text-white/25 mt-1">{t("dossier.baseline_reference")}</div>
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
            {alert.spillover_districts.length > 0 && (
              <div className="mt-3 space-y-2">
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
          </div>

          {/* STEP 2: ASSESSMENT */}
          <div className="relative pb-6">
            <div className="absolute left-[-21px] top-0.5 w-[22px] h-[22px] rounded-full bg-tactical-900 border border-white/20 flex items-center justify-center">
              <span className="text-[9px] font-mono font-bold text-white/60">2</span>
            </div>
            <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3">Assessment</div>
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
                <p className="text-[13px] font-sans text-white/70">
                  {t(`alert_detail.${trafficLight.color.toLowerCase()}_note`)}
                </p>
              </div>
            </div>
            <HistoricalHitRate alert={alert} />
            <div className="mt-3 bg-tactical-800 border border-white/10 rounded-lg p-4">
              <div className={`text-[10px] font-mono mb-1 uppercase tracking-widest ${tagColor}`}>
                {t("dossier.operational_meaning")}
              </div>
              <p className="text-white font-sans font-medium text-base">{meaning}</p>
            </div>
          </div>

          {/* STEP 3: CONTEXT */}
          <div className="relative pb-6">
            <div className="absolute left-[-21px] top-0.5 w-[22px] h-[22px] rounded-full bg-tactical-900 border border-white/20 flex items-center justify-center">
              <span className="text-[9px] font-mono font-bold text-white/60">3</span>
            </div>
            <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3">Context</div>
            <div className="bg-tactical-800 border border-white/10 rounded-lg p-4 mb-3">
              <div className="text-[10px] font-mono text-white/40 mb-2 uppercase tracking-widest">
                {t("dossier.recommended_actions")} // {functionTag} / {briefingType.toUpperCase()}
              </div>
              <ul className="space-y-2 text-[13px] font-sans text-white/70">
                {actions.map((action, i) => (
                  <li key={i} className="flex items-start">
                    <span className="text-alert-critical mr-2">&rsaquo;</span> {action}
                  </li>
                ))}
              </ul>
            </div>
            <ProgrammeExposure
              country={alert.country}
              admin2={alert.admin2}
              geoKey={alert.geo_key}
            />
          </div>

          {/* STEP 4: RESPOND / ESCALATE */}
          <div className="relative pb-2">
            <div className={`absolute left-[-21px] top-0.5 w-[22px] h-[22px] rounded-full flex items-center justify-center ${
              alert.status === "escalated"
                ? "bg-alert-elevated/20 border border-alert-elevated/40"
                : alert.status === "responded"
                ? "bg-alert-responded/20 border border-alert-responded/40"
                : "bg-tactical-900 border border-alert-critical/40"
            }`}>
              <span className={`text-[9px] font-mono font-bold ${
                alert.status === "escalated"
                  ? "text-alert-elevated"
                  : alert.status === "responded"
                  ? "text-alert-responded"
                  : "text-alert-critical"
              }`}>4</span>
            </div>
            <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-white/30 mb-3">Respond</div>

            {alert.status === "escalated" ? (
              <EscalationSummary alert={alert} />
            ) : (
              <DossierActionTabs alert={alert} actions={actions} />
            )}
          </div>
        </div>

        {/* Data source attribution */}
        <div className="mt-4 pt-3 border-t border-white/8">
          <p className="text-[9px] font-mono text-white/25 leading-relaxed">
            Source: ACLED (Armed Conflict Location &amp; Event Data). Co-occurrence detection via TREMOR L1 pipeline.
            Baseline period: rolling 52-week window. Methodology: event-type co-occurrence with Bonferroni-corrected significance thresholds.
          </p>
        </div>
      </div>
    </aside>
  );
}

function DossierActionTabs({ alert, actions }: { alert: Alert; actions: string[] }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<"respond" | "escalate">("respond");

  if (alert.status === "responded") {
    return <ResponseForm alert={alert} actions={actions} />;
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-1 mb-4">
        <button
          type="button"
          onClick={() => setTab("respond")}
          className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
            tab === "respond"
              ? "bg-white/20 border-white/60 text-white font-bold"
              : "bg-transparent border-white/8 text-white/30 hover:text-white/50"
          }`}
        >
          {t("dossier.respond_tab")}
        </button>
        <button
          type="button"
          onClick={() => setTab("escalate")}
          className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
            tab === "escalate"
              ? "bg-alert-elevated/20 border-alert-elevated/60 text-alert-elevated font-bold"
              : "bg-transparent border-white/8 text-white/30 hover:text-white/50"
          }`}
        >
          {t("dossier.escalate_tab")}
        </button>
      </div>
      {tab === "respond" ? (
        <ResponseForm alert={alert} actions={actions} />
      ) : (
        <EscalationForm alert={alert} />
      )}
    </div>
  );
}
