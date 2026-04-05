import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSentinelData } from "@/hooks/useSentinelData";
import { Radio, ChevronUp } from "lucide-react";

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
  const [expanded, setExpanded] = useState(false);

  if (aggregates.length === 0) {
    return (
      <div className="px-4 py-2 flex items-center gap-2">
        <Radio size={11} className="text-[var(--tremor-text-muted)]" />
        <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
          {t("dashboard.sentinel_empty")}
        </span>
      </div>
    );
  }

  const total = aggregates.reduce((sum, a) => sum + a.count, 0);

  return (
    <div>
      {/* Desktop: horizontal strip */}
      <div className="hidden md:flex items-center gap-4 px-4 py-2">
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Radio size={11} className="text-tremor-cool" />
          <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
            {t("dashboard.sentinel_title")}
          </span>
          <span className="text-[10px] font-mono text-[var(--tremor-text-muted)] ml-1">{total}</span>
        </div>
        <div className="w-px h-3 bg-[var(--tremor-border)]" />
        {aggregates.map((agg) => (
          <div key={agg.observation_type} className="flex-shrink-0 flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-tremor-cool" />
            <span className="text-[10px] text-[var(--tremor-text)]">
              {TYPE_LABELS[agg.observation_type] || agg.observation_type}
            </span>
            <span className="text-[9px] font-mono text-[var(--tremor-text-muted)]">
              {agg.count}
            </span>
          </div>
        ))}
      </div>

      {/* Mobile: collapsible drawer */}
      <div className="md:hidden">
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between px-4 py-2"
        >
          <div className="flex items-center gap-1.5">
            <Radio size={11} className="text-tremor-cool" />
            <span className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase">
              {t("dashboard.sentinel_title")}
            </span>
            <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">{total}</span>
          </div>
          <ChevronUp
            size={12}
            className={`text-[var(--tremor-text-muted)] transition-transform duration-150 ${expanded ? "" : "rotate-180"}`}
          />
        </button>
        {expanded && (
          <div className="px-4 pb-3 space-y-1.5">
            {aggregates.map((agg) => (
              <div key={agg.observation_type} className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-1 h-1 rounded-full bg-tremor-cool" />
                  <span className="text-[11px] text-[var(--tremor-text)]">
                    {TYPE_LABELS[agg.observation_type] || agg.observation_type}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
                  {agg.count}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
