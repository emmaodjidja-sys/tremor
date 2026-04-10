import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useAlerts } from "@/hooks/useAlerts";
import { useAlertStore } from "@/stores/alertStore";
import { Navbar } from "@/components/Navbar";
import { AlertCard } from "@/components/AlertCard";
import { DistrictMap } from "@/components/DistrictMap";
import { Dossier } from "@/components/Dossier";
import { SentinelFeed } from "@/components/SentinelFeed";
import { ClassificationBanner } from "@/components/ClassificationBanner";
import { PreferencesDrawer } from "@/components/PreferencesDrawer";
import { useUserStore } from "@/stores/userStore";
import type { FeatureCollection } from "geojson";

export function Dashboard() {
  const { t } = useTranslation();
  const { alerts } = useAlerts();
  const { selectedAlertId, selectAlert } = useAlertStore();
  const { user } = useUserStore();
  const [boundaries, setBoundaries] = useState<FeatureCollection | null>(null);
  const [scanlines, setScanlines] = useState(true);
  const [mobileView, setMobileView] = useState<"map" | "alerts" | "dossier">("map");
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [onboardingShown, setOnboardingShown] = useState(false);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  // Auto-open drawer for onboarding
  useEffect(() => {
    if (user && !user.onboarding_complete && !onboardingShown) {
      setPrefsOpen(true);
      setOnboardingShown(true);
    }
  }, [user, onboardingShown]);

  useEffect(() => {
    fetch("/boundaries.json")
      .then((r) => r.json())
      .then((data) => setBoundaries(data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "S" && e.shiftKey) {
        setScanlines((v) => !v);
        return;
      }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && alerts.length > 0) {
        e.preventDefault();
        const currentIdx = alerts.findIndex((a) => a.id === selectedAlertId);
        let nextIdx: number;
        if (e.key === "ArrowDown") {
          nextIdx = currentIdx < alerts.length - 1 ? currentIdx + 1 : 0;
        } else {
          nextIdx = currentIdx > 0 ? currentIdx - 1 : alerts.length - 1;
        }
        selectAlert(alerts[nextIdx].id);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [alerts, selectedAlertId, selectAlert]);

  useEffect(() => {
    if (!selectedAlertId && alerts.length > 0) {
      selectAlert(alerts[0].id);
    }
  }, [alerts, selectedAlertId, selectAlert]);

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

  // Mobile: when alert is selected, auto-switch to dossier view
  const handleMobileSelect = useCallback((id: string) => {
    selectAlert(id);
    setMobileView("dossier");
  }, [selectAlert]);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden">
      {scanlines && <div className="scanlines" />}

      <ClassificationBanner />
      <Navbar onOpenPreferences={() => setPrefsOpen(true)} />
      <PreferencesDrawer
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        isOnboarding={!user?.onboarding_complete}
      />

      {/* Mobile tab bar — visible only on small screens */}
      <div className="lg:hidden flex border-b border-white/10 bg-tactical-900">
        {(["map", "alerts", "dossier"] as const).map((view) => (
          <button
            key={view}
            onClick={() => setMobileView(view)}
            className={`flex-1 py-2 text-[10px] font-mono uppercase tracking-widest transition-colors ${
              mobileView === view
                ? "text-white border-b border-alert-critical"
                : "text-white/30"
            }`}
          >
            {view === "map" && <><i className="fas fa-map mr-1" />{t("nav.dashboard")}</>}
            {view === "alerts" && <><i className="fas fa-bell mr-1" />{t("dashboard.title")} ({alerts.length})</>}
            {view === "dossier" && <><i className="fas fa-file-lines mr-1" />Dossier</>}
          </button>
        ))}
      </div>

      {/* Desktop: three-panel layout */}
      <main className="flex-1 hidden lg:flex overflow-hidden relative z-10 p-4 gap-4">
        {/* LEFT: Alert Sidebar */}
        <aside className="w-80 hud-panel rounded-lg flex flex-col border border-white/5">
          <div className="p-4 border-b border-white/5">
            <div className="flex justify-between items-center">
              <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-white/50">
                {t("dashboard.title")}
              </h2>
              <span className="font-mono text-xs bg-white/10 px-2 py-0.5 rounded">
                {alerts.length}
              </span>
            </div>
            {alerts.length > 0 && (
              <div className="flex items-center gap-1 mt-2">
                {(["critical", "high", "elevated", "watch"] as const).map((s) => {
                  const count = alerts.filter((a) => a.severity === s).length;
                  if (count === 0) return null;
                  const color = { critical: "#ff2a2a", high: "#f59e0b", elevated: "#f59e0b", watch: "#6b7280" }[s];
                  return (
                    <div key={s} className="flex items-center gap-1" title={`${count} ${s}`}>
                      <div
                        className="h-2 rounded-sm"
                        style={{ width: `${Math.max(count * 16, 8)}px`, backgroundColor: color, opacity: s === "elevated" ? 0.6 : 1 }}
                      />
                      <span className="text-[9px] font-mono text-white/40">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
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
                  <AlertCard alert={alert} isSelected={alert.id === selectedAlertId} onSelect={selectAlert} />
                </div>
              ))
            )}
          </div>
        </aside>

        {/* CENTER: Map */}
        <div className="flex-1 relative map-bg rounded-lg overflow-hidden border border-white/5">
          <DistrictMap alerts={alerts} selectedAlertId={selectedAlertId} onSelectAlert={selectAlert} boundaries={boundaries} />
        </div>

        {/* RIGHT: Dossier */}
        {selectedAlert ? (
          <Dossier alert={selectedAlert} />
        ) : (
          <aside className="w-[450px] hud-panel rounded-lg flex items-center justify-center border border-white/5">
            <p className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
              {t("dashboard.select_alert")}
            </p>
          </aside>
        )}
      </main>

      {/* Mobile: single panel view */}
      <main className="flex-1 lg:hidden overflow-hidden relative z-10">
        {/* Map view */}
        {mobileView === "map" && (
          <div className="h-full relative map-bg">
            <DistrictMap alerts={alerts} selectedAlertId={selectedAlertId} onSelectAlert={handleMobileSelect} boundaries={boundaries} />
          </div>
        )}

        {/* Alerts view */}
        {mobileView === "alerts" && (
          <div className="h-full overflow-y-auto p-3 space-y-2">
            {alerts.length === 0 ? (
              <div className="flex items-center justify-center h-32">
                <p className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
                  {t("dashboard.no_alerts")}
                </p>
              </div>
            ) : (
              alerts.map((alert) => (
                <AlertCard key={alert.id} alert={alert} isSelected={alert.id === selectedAlertId} onSelect={handleMobileSelect} />
              ))
            )}
          </div>
        )}

        {/* Dossier view */}
        {mobileView === "dossier" && (
          <div className="h-full overflow-y-auto">
            {selectedAlert ? (
              <div className="p-3">
                <Dossier alert={selectedAlert} />
              </div>
            ) : (
              <div className="flex items-center justify-center h-32">
                <p className="text-[10px] font-mono text-white/30 uppercase tracking-widest">
                  {t("dashboard.select_alert")}
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      <SentinelFeed />
      <ClassificationBanner />
    </div>
  );
}
