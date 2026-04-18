import { useTranslation } from "react-i18next";
import { useSentinelData } from "@/hooks/useSentinelData";

const TYPE_KEYS: Record<string, string> = {
  military_movement: "sentinel.military_movement",
  road_closure: "sentinel.road_closure",
  market_closure: "sentinel.market_closure",
  displacement: "sentinel.displacement",
  recruitment: "sentinel.recruitment",
  governance_disruption: "sentinel.governance_disruption",
  other: "sentinel.other",
};

export function SentinelFeed() {
  const { t } = useTranslation();
  const { aggregates } = useSentinelData();

  const total = aggregates.reduce((sum, a) => sum + a.count, 0);

  if (aggregates.length === 0) {
    return (
      <footer className="hud-chrome border-t border-white/10 h-8 flex items-center px-4 z-50 text-[10px] font-mono uppercase tracking-widest text-white/60">
        <div className="flex items-center space-x-2">
          <i className="fas fa-eye text-white/30" />
          <span>{t("dashboard.sentinel_empty")}</span>
        </div>
      </footer>
    );
  }

  // Duplicate items for seamless loop
  const items = [...aggregates, ...aggregates];

  return (
    <footer className="hud-chrome border-t border-white/10 h-8 flex items-center px-4 z-50 text-[10px] font-mono uppercase tracking-widest text-white/60">
      <div className="flex items-center space-x-2 mr-6 text-white flex-shrink-0">
        <i className="fas fa-eye text-alert-safe" />
        <span className="font-bold">{t("sentinel.community_obs_7d")} {total}</span>
      </div>
      <div className="flex-1 overflow-hidden relative">
        <div className="flex space-x-8 whitespace-nowrap" style={{ animation: "marquee 20s linear infinite" }}>
          {items.map((agg, i) => (
            <span key={`${agg.observation_type}-${i}`}>
              <span className={agg.observation_type === "displacement" || agg.observation_type === "military_movement" ? "text-alert-critical" : "text-alert-elevated"}>
                &#9642;
              </span>{" "}
              {t(TYPE_KEYS[agg.observation_type] || agg.observation_type)}: {agg.count}
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}
