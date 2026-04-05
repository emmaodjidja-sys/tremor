import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import type { Alert } from "@/lib/types";
import { useTrafficLight } from "@/hooks/useTrafficLight";
import { TrafficLight } from "./TrafficLight";
import { SurpriseIndicator } from "./SurpriseIndicator";
import { ChevronRight } from "lucide-react";

const SEVERITY_BORDER: Record<string, string> = {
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

const SEVERITY_BG: Record<string, string> = {
  critical: "bg-severity-critical/10",
  high: "bg-severity-high/10",
  elevated: "bg-severity-elevated/10",
  watch: "bg-severity-watch/10",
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
      className={`group w-full text-left border-l-[3px] ${SEVERITY_BORDER[alert.severity]} transition-all duration-150 ${
        isSelected
          ? "bg-tremor-warm/5"
          : "hover:bg-[var(--tremor-bg-card)]"
      }`}
    >
      <div className="px-4 py-3">
        {/* Location + severity badge */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <TrafficLight color={trafficLight.color} size="sm" />
              <span className="text-[13px] font-medium text-[var(--tremor-text)] truncate">
                {alert.admin2}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--tremor-text-muted)] pl-4">
              {alert.admin1 ? `${alert.admin1}, ` : ""}{alert.country}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span className={`inline-flex px-1.5 py-0.5 text-[9px] font-mono font-medium uppercase tracking-wider ${SEVERITY_BG[alert.severity]} ${SEVERITY_TEXT[alert.severity]}`}>
              {t(`threshold.${alert.severity}`)}
            </span>
            <span className="text-[10px] text-[var(--tremor-text-muted)] font-mono">
              {detectedDate}
            </span>
          </div>
        </div>

        {/* Metrics strip */}
        <div className="mt-2.5 flex items-center gap-2 pl-4">
          <span className="text-[10px] text-[var(--tremor-text-muted)] font-mono">
            {t("alert_card.types_count", { count: alert.composite_types })}
          </span>
          {alert.surprise_score !== null && (
            <>
              <span className="text-[var(--tremor-border)]">·</span>
              <SurpriseIndicator score={alert.surprise_score} isNovel={alert.is_novel} />
            </>
          )}
          {alert.spillover_districts.length > 0 && (
            <>
              <span className="text-[var(--tremor-border)]">·</span>
              <span className="text-[10px] text-tremor-gold font-mono">
                {t("alert_card.spillover_count", { count: alert.spillover_districts.length })}
              </span>
            </>
          )}
          <ChevronRight
            size={12}
            className="ml-auto text-[var(--tremor-border)] group-hover:text-[var(--tremor-text-muted)] transition-colors"
          />
        </div>

        {/* Function tag */}
        {alert.function_tag && (
          <div className="mt-2 pl-4">
            <span className={`text-[9px] font-mono tracking-wider ${
              alert.function_tag === "STRATEGIC" ? "text-severity-critical/70" :
              alert.function_tag === "CONCURRENT" ? "text-tremor-gold/70" :
              "text-tremor-cool/70"
            }`}>
              {alert.function_tag}
            </span>
          </div>
        )}
      </div>
    </button>
  );
}
