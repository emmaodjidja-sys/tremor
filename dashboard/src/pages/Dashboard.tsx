import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useAlerts } from "@/hooks/useAlerts";
import { useAlertStore } from "@/stores/alertStore";
import { Navbar } from "@/components/Navbar";
import { DataStaleBanner } from "@/components/DataStaleBanner";
import { AlertCard } from "@/components/AlertCard";
import { DistrictMap } from "@/components/DistrictMap";
import { SentinelFeed } from "@/components/SentinelFeed";
import type { FeatureCollection } from "geojson";
import type { Severity } from "@/lib/types";

const SEVERITY_ORDER: Severity[] = ["critical", "high", "elevated", "watch"];

export function Dashboard() {
  const { t } = useTranslation();
  const { alerts } = useAlerts();
  const { selectedAlertId, selectAlert } = useAlertStore();
  const [boundaries, setBoundaries] = useState<FeatureCollection | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  useEffect(() => {
    fetch("/boundaries.json")
      .then((r) => r.json())
      .then((data) => setBoundaries(data))
      .catch(() => {});
  }, []);

  // Scroll to selected card when map polygon is clicked
  useEffect(() => {
    if (selectedAlertId) {
      const el = cardRefs.current.get(selectedAlertId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [selectedAlertId]);

  const setCardRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      cardRefs.current.set(id, el);
    } else {
      cardRefs.current.delete(id);
    }
  }, []);

  const severityCounts = SEVERITY_ORDER.map((s) => ({
    severity: s,
    count: alerts.filter((a) => a.severity === s).length,
  }));

  return (
    <div className="h-screen flex flex-col bg-[var(--tremor-bg)] overflow-hidden">
      <Navbar />
      <DataStaleBanner />

      {/* Main content */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* Map panel */}
        <div className="h-[45vh] md:h-auto md:flex-[65] relative">
          <DistrictMap
            alerts={alerts}
            selectedAlertId={selectedAlertId}
            onSelectAlert={selectAlert}
            boundaries={boundaries}
          />
        </div>

        {/* Alert panel */}
        <div className="flex-1 md:flex-[35] flex flex-col min-h-0 border-l border-[var(--tremor-border)] bg-[var(--tremor-bg)]">
          {/* Panel header */}
          <div className="px-4 py-3 border-b border-[var(--tremor-border)] bg-[var(--tremor-bg-alt)]">
            <div className="flex items-center justify-between">
              <h1 className="text-[10px] font-mono font-medium tracking-wider text-[var(--tremor-text-muted)] uppercase">
                {t("dashboard.title")}
              </h1>
              <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
                {alerts.length}
              </span>
            </div>
            {alerts.length > 0 && (
              <div className="flex items-center gap-3 mt-2">
                {severityCounts.filter((s) => s.count > 0).map(({ severity, count }) => (
                  <div key={severity} className="flex items-center gap-1">
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: {
                          critical: "#dc2626",
                          high: "#c4704b",
                          elevated: "#d4a04a",
                          watch: "#6b7280",
                        }[severity],
                      }}
                    />
                    <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
                      {count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Alert list */}
          <div className="flex-1 overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="flex items-center justify-center h-full px-4">
                <p className="text-[11px] text-[var(--tremor-text-muted)]">
                  {t("dashboard.no_alerts")}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--tremor-border)]">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    ref={(el) => setCardRef(alert.id, el)}
                  >
                    <AlertCard
                      alert={alert}
                      isSelected={alert.id === selectedAlertId}
                      onSelect={selectAlert}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sentinel strip */}
      <div className="border-t border-[var(--tremor-border)] bg-[var(--tremor-bg-alt)]">
        <SentinelFeed />
      </div>
    </div>
  );
}
