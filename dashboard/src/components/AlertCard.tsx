import { useTranslation } from "react-i18next";
import type { Alert } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";

interface Props {
  alert: Alert;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

function expiryInfo(expiresAt: string | null): { label: string; urgent: boolean; expired: boolean } | null {
  if (!expiresAt) return null;
  const daysLeft = Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "EXPIRED", urgent: true, expired: true };
  if (daysLeft <= 7) return { label: `${daysLeft}d`, urgent: daysLeft <= 3, expired: false };
  return null;
}

export function AlertCard({ alert, isSelected, onSelect }: Props) {
  const { t } = useTranslation();
  const trafficLight = useTrafficLight(alert);

  const isCritical = alert.severity === "critical";
  const isHigh = alert.severity === "high";

  const isElevated = alert.severity === "elevated";

  const severityColor = isCritical
    ? "text-alert-critical"
    : isHigh
    ? "text-alert-high"
    : isElevated
    ? "text-alert-elevated"
    : "text-white/50";

  const borderColor = isCritical
    ? "border-alert-critical/30"
    : isHigh
    ? "border-alert-high/30"
    : isElevated
    ? "border-alert-elevated/20"
    : "border-white/5";

  const bgClass = isCritical
    ? "bg-[rgba(255,42,42,0.1)]"
    : isSelected
    ? "bg-white/5"
    : "bg-tactical-800";

  const leftBorder = isCritical
    ? "bg-alert-critical"
    : isHigh
    ? "bg-alert-elevated"
    : alert.severity === "elevated"
    ? "bg-alert-elevated/50"
    : "bg-white/20";

  const expiry = expiryInfo(alert.expires_at);

  return (
    <button
      type="button"
      onClick={() => onSelect(alert.id)}
      className={`w-full text-left ${bgClass} border ${borderColor} rounded ${isCritical ? "p-4" : "p-3"} cursor-pointer hover:bg-white/5 transition relative overflow-hidden ${expiry?.expired ? "opacity-60" : ""}`}
    >
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${leftBorder}`} />

      <div className="flex justify-between items-start mb-2 pl-2">
        <div>
          <h3 className={`font-bold text-white ${isCritical ? "text-lg" : "text-base"}`}>{alert.admin2}</h3>
          <p className="text-[10px] text-white/60 font-mono uppercase">
            {alert.admin1 ? `${alert.admin1}, ` : ""}{alert.country}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {expiry && (
            <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 ${
              expiry.expired
                ? "text-alert-critical bg-alert-critical/20 border border-alert-critical/30"
                : expiry.urgent
                ? "text-alert-critical"
                : "text-white/40"
            }`}>
              {expiry.expired ? t("alert_card.expired") : t("alert_card.expires_in", { days: expiry.label })}
            </span>
          )}
          <span
            className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-widest ${
              isCritical
                ? "bg-alert-critical text-white"
                : `${severityColor} border ${borderColor}`
            }`}
          >
            {t(`threshold.${alert.severity}`)}
          </span>
        </div>
      </div>

      <div className="pl-2 mt-3 flex space-x-3 text-[10px] font-mono">
        <span className={`${severityColor} border ${borderColor} px-1`}>
          {alert.composite_types} {t("alert_card.types_label")}
        </span>
        {alert.surprise_score !== null && (
          <span className={`${alert.is_novel ? "text-alert-elevated border border-alert-elevated/30" : "text-white/70 border border-white/20"} px-1`}>
            {alert.surprise_score.toFixed(2)}{alert.is_novel ? ` ${t("alert_card.novel")}` : ""}
          </span>
        )}
        {alert.spillover_districts.length > 0 && (
          <span className="text-alert-elevated/70 border border-alert-elevated/20 px-1">
            +{alert.spillover_districts.length} {t("alert_card.spill")}
          </span>
        )}
      </div>

      <div className="pl-2 mt-2 flex items-center space-x-2">
        {alert.status === "escalated" ? (
          <>
            <div className="w-2 h-2 rounded-full bg-alert-elevated" />
            <span className="text-[9px] font-mono text-alert-elevated uppercase">
              {t("alert_card.escalated")}
            </span>
          </>
        ) : alert.status === "responded" ? (
          <>
            <div className="w-2 h-2 rounded-full bg-alert-responded" />
            <span className="text-[9px] font-mono text-alert-responded uppercase">
              {t("alert_card.responded")}
            </span>
          </>
        ) : (
          <>
            <div className={`w-2 h-2 rounded-full ${
              trafficLight.color === "RED" ? "bg-alert-critical"
              : trafficLight.color === "AMBER" ? "bg-alert-elevated"
              : "bg-alert-safe"
            }`} />
            <span className="text-[9px] font-mono text-white/40 uppercase">
              {trafficLight.color === "RED" ? t("alert_card.condition_red") : trafficLight.color === "AMBER" ? t("alert_card.caution") : t("alert_card.nominal")}
            </span>
          </>
        )}
      </div>
    </button>
  );
}
