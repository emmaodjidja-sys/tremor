import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { Alert } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";
import { TrafficLight } from "./TrafficLight";
import { SurpriseIndicator } from "./SurpriseIndicator";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "border-l-severity-critical",
  high: "border-l-severity-high",
  elevated: "border-l-severity-elevated",
  watch: "border-l-severity-watch",
};

const SEVERITY_TEXT: Record<string, string> = {
  critical: "text-severity-critical",
  high: "text-severity-high",
  elevated: "text-severity-elevated",
  watch: "text-severity-watch",
};

interface Props {
  alert: Alert;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

export function AlertCard({ alert, isSelected, onSelect }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const trafficLight = useTrafficLight(alert);

  const detectedDate = new Date(alert.detected_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return (
    <button
      type="button"
      onClick={() => {
        onSelect(alert.id);
        navigate(`/alert/${alert.id}`);
      }}
      className={`w-full text-left px-4 py-3 border-l-2 ${
        SEVERITY_COLORS[alert.severity]
      } bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel transition-colors duration-150 ${
        isSelected ? "ring-1 ring-tremor-warm" : ""
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <TrafficLight color={trafficLight.color} size="sm" />
            <span className="text-sm font-medium text-[var(--tremor-text)] truncate">
              {alert.admin2}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--tremor-text-muted)]">
            {alert.country}{alert.admin1 ? `, ${alert.admin1}` : ""}
          </p>
        </div>
        <div className="flex-shrink-0 text-right">
          <span className={`text-[10px] font-mono font-medium uppercase ${SEVERITY_TEXT[alert.severity] || ""}`}>
            {t(`threshold.${alert.severity}`)}
          </span>
          <p className="text-[10px] text-[var(--tremor-text-muted)]">
            {detectedDate}
          </p>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-3 text-xs text-[var(--tremor-text-muted)]">
        <span>{t("dashboard.types", { count: alert.composite_types })}</span>
        {alert.surprise_score !== null && (
          <SurpriseIndicator score={alert.surprise_score} isNovel={alert.is_novel} />
        )}
      </div>

      {alert.spillover_districts.length > 0 && (
        <p className="mt-1 text-[10px] text-tremor-gold">
          {t("dashboard.spillover", { count: alert.spillover_districts.length })}
        </p>
      )}
    </button>
  );
}
