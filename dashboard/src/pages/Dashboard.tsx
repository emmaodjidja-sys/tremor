import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useAlerts } from "@/hooks/useAlerts";
import { useAlertStore } from "@/stores/alertStore";
import { Navbar } from "@/components/Navbar";
import { DataStaleBanner } from "@/components/DataStaleBanner";
import { OfflineBanner } from "@/components/OfflineBanner";
import { AlertCard } from "@/components/AlertCard";
import { DistrictMap } from "@/components/DistrictMap";
import { SentinelFeed } from "@/components/SentinelFeed";
import type { FeatureCollection } from "geojson";

export function Dashboard() {
  const { t } = useTranslation();
  const { alerts } = useAlerts();
  const { selectedAlertId, selectAlert } = useAlertStore();
  const [boundaries, setBoundaries] = useState<FeatureCollection | null>(null);

  useEffect(() => {
    fetch("/boundaries.json")
      .then((r) => r.json())
      .then((data) => setBoundaries(data))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--tremor-bg)]">
      <Navbar />
      <DataStaleBanner />
      <OfflineBanner />

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <div className="h-[50vh] md:h-auto md:flex-[65] relative">
          <DistrictMap
            alerts={alerts}
            selectedAlertId={selectedAlertId}
            onSelectAlert={selectAlert}
            boundaries={boundaries}
          />
        </div>

        <div className="flex-1 md:flex-[35] border-l border-[var(--tremor-border)] overflow-y-auto">
          <div className="px-4 py-3 border-b border-[var(--tremor-border)]">
            <h1 className="text-sm font-medium text-[var(--tremor-text)]">
              {t("dashboard.title")}
            </h1>
          </div>

          {alerts.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs text-[var(--tremor-text-muted)]">
                {t("dashboard.no_alerts")}
              </p>
            </div>
          ) : (
            <div className="p-2 space-y-2">
              {alerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  isSelected={alert.id === selectedAlertId}
                  onSelect={selectAlert}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--tremor-border)] bg-[var(--tremor-bg-alt)]">
        <SentinelFeed />
      </div>
    </div>
  );
}
