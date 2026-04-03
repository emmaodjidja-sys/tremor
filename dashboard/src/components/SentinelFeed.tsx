import { useTranslation } from "react-i18next";
import { useSentinelData } from "@/hooks/useSentinelData";

const TYPE_LABELS: Record<string, string> = {
  military_movement: "Military movement",
  road_closure: "Road closure",
  market_closure: "Market closure",
  displacement: "Displacement",
  recruitment: "Recruitment",
  governance_disruption: "Governance disruption",
  other: "Other",
};

export function SentinelFeed() {
  const { t } = useTranslation();
  const { aggregates } = useSentinelData();

  if (aggregates.length === 0) {
    return (
      <div className="px-4 py-3 text-xs text-[var(--tremor-text-muted)]">
        {t("dashboard.sentinel_empty")}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4 px-4 py-2 overflow-x-auto">
      <span className="flex-shrink-0 text-xs font-medium text-[var(--tremor-text-muted)]">
        {t("dashboard.sentinel_title")}
      </span>
      {aggregates.map((agg) => (
        <div
          key={agg.observation_type}
          className="flex-shrink-0 flex items-center gap-1.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-tremor-cool" />
          <span className="text-[11px] text-[var(--tremor-text)]">
            {TYPE_LABELS[agg.observation_type] || agg.observation_type}
          </span>
          <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
            {agg.count}
          </span>
        </div>
      ))}
    </div>
  );
}
