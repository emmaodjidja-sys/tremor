import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useAlerts } from "@/hooks/useAlerts";
import { useAlertStore } from "@/stores/alertStore";
import { Navbar } from "@/components/Navbar";
import { AlertCard } from "@/components/AlertCard";
import { DistrictMap } from "@/components/DistrictMap";
import { Dossier } from "@/components/Dossier";
import { SentinelFeed } from "@/components/SentinelFeed";
import type { FeatureCollection } from "geojson";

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

  // Auto-select first alert if none selected
  useEffect(() => {
    if (!selectedAlertId && alerts.length > 0) {
      selectAlert(alerts[0].id);
    }
  }, [alerts, selectedAlertId, selectAlert]);

  // Scroll to selected card
  useEffect(() => {
    if (selectedAlertId) {
      const el = cardRefs.current.get(selectedAlertId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }, [selectedAlertId]);

  const setCardRef = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) cardRefs.current.set(id, el);
    else cardRefs.current.delete(id);
  }, []);

  const selectedAlert = alerts.find((a) => a.id === selectedAlertId);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {/* Scanlines */}
      <div className="scanlines" />

      <Navbar />

      <main className="flex-1 flex overflow-hidden relative z-10 p-4 gap-4">
        {/* LEFT: Alert Sidebar */}
        <aside className="w-80 hud-panel rounded-lg flex flex-col border border-white/5">
          <div className="p-4 border-b border-white/5 flex justify-between items-center">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white/50">
              {t("dashboard.title")}
            </h2>
            <span className="font-mono text-xs bg-white/10 px-2 py-0.5 rounded">
              {alerts.length}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {alerts.length === 0 ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
                  {t("dashboard.no_alerts")}
                </p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div key={alert.id} ref={(el) => setCardRef(alert.id, el)}>
                  <AlertCard
                    alert={alert}
                    isSelected={alert.id === selectedAlertId}
                    onSelect={selectAlert}
                  />
                </div>
              ))
            )}
          </div>
        </aside>

        {/* CENTER: Map */}
        <div className="flex-1 relative map-bg rounded-lg overflow-hidden border border-white/5">
          <DistrictMap
            alerts={alerts}
            selectedAlertId={selectedAlertId}
            onSelectAlert={selectAlert}
            boundaries={boundaries}
          />
        </div>

        {/* RIGHT: Dossier */}
        {selectedAlert ? (
          <Dossier alert={selectedAlert} />
        ) : (
          <aside className="w-[450px] hud-panel rounded-lg flex items-center justify-center border border-white/5">
            <p className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
              Select an alert
            </p>
          </aside>
        )}
      </main>

      <SentinelFeed />
    </div>
  );
}
