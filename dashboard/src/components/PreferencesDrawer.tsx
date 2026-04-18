import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { updateUserPreferences, completeOnboarding } from "@/lib/auth";
import type { Severity, BriefingType, UserPreferences } from "@/lib/types";

const AVAILABLE_COUNTRIES = [
  "Burkina Faso",
  "Mali",
  "Niger",
  "Nigeria",
  "Cameroon",
  "Chad",
  "Togo",
];

const COUNTRY_CODES: Record<string, string> = {
  "Burkina Faso": "BF",
  Mali: "ML",
  Niger: "NE",
  Nigeria: "NG",
  Cameroon: "CM",
  Chad: "TD",
  Togo: "TG",
};

const SEVERITIES: Severity[] = ["watch", "elevated", "high", "critical"];

const BRIEFING_TYPES: BriefingType[] = ["programme", "security", "executive"];

const SEVERITY_COLORS: Record<Severity, string> = {
  watch: "#6b7280",
  elevated: "#facc15",
  high: "#f59e0b",
  critical: "#ff2a2a",
};

function riskLabel(val: number): string {
  if (val <= 0.05) return "CONSERVATIVE";
  if (val <= 0.1) return "MODERATE";
  return "PERMISSIVE";
}

interface Props {
  open: boolean;
  onClose: () => void;
  isOnboarding?: boolean;
}

export function PreferencesDrawer({ open, onClose, isOnboarding }: Props) {
  const { t } = useTranslation();
  const { user, preferences, setUser, setPreferences } = useUserStore();

  const [countries, setCountries] = useState<string[]>([]);
  const [severity, setSeverity] = useState<Severity>("elevated");
  const [briefing, setBriefing] = useState<BriefingType>("programme");
  const [riskTolerance, setRiskTolerance] = useState(0.05);
  const [pauseCost, setPauseCost] = useState<"minimal" | "moderate" | "severe">("moderate");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDiscard, setShowDiscard] = useState(false);

  useEffect(() => {
    if (open && preferences) {
      setCountries(preferences.countries || []);
      setSeverity(preferences.severity_threshold || "elevated");
      setBriefing(preferences.briefing_type || "programme");
      setRiskTolerance(preferences.risk_tolerance ?? 0.05);
      setPauseCost(preferences.pause_cost || "moderate");
      setShowDiscard(false);
    }
  }, [open, preferences]);

  const isDirty =
    preferences != null && (
      JSON.stringify(countries.slice().sort()) !== JSON.stringify((preferences.countries || []).slice().sort()) ||
      severity !== (preferences.severity_threshold || "elevated") ||
      briefing !== (preferences.briefing_type || "programme") ||
      riskTolerance !== (preferences.risk_tolerance ?? 0.05) ||
      pauseCost !== (preferences.pause_cost || "moderate")
    );

  function handleBackdropClick() {
    if (isDirty) {
      setShowDiscard(true);
    } else {
      onClose();
    }
  }

  const toggleCountry = useCallback((c: string) => {
    setCountries((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c],
    );
  }, []);

  async function handleApply() {
    if (!user) return;
    setSaving(true);
    setError(null);

    const updated: Partial<UserPreferences> = {
      countries,
      severity_threshold: severity,
      briefing_type: briefing,
      risk_tolerance: riskTolerance,
      pause_cost: pauseCost,
    };

    // Demo mode: skip Supabase, update store directly
    if (user.id === "demo-user-001") {
      setPreferences({ ...preferences!, ...updated } as UserPreferences);
      if (isOnboarding) {
        setUser({ ...user, onboarding_complete: true });
      }
      setSaving(false);
      onClose();
      return;
    }

    try {
      const result = await updateUserPreferences(user.id, updated);
      if (result) setPreferences(result);
      if (isOnboarding) {
        await completeOnboarding(user.id);
        setUser({ ...user, onboarding_complete: true });
      }
      onClose();
    } catch {
      setError(t("errors.preferences_failed"));
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <>
      {/* Discard confirmation */}
      {showDiscard && (
        <div className="fixed inset-0 z-[950] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowDiscard(false)} />
          <div className="relative z-10 hud-panel border border-white/10 p-6 max-w-sm w-full mx-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
              {t("prefs.discard_title")}
            </h3>
            <p className="text-[12px] text-white/70 mb-6">
              {t("prefs.discard_body")}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDiscard(false)}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
              >
                {t("prefs.discard_cancel")}
              </button>
              <button
                onClick={() => { setShowDiscard(false); onClose(); }}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-alert-critical/20 border border-alert-critical/40 text-alert-critical hover:bg-alert-critical/30 transition-colors"
              >
                {t("prefs.discard_confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 z-[900] transition-opacity"
        onClick={handleBackdropClick}
      />

      {/* Drawer */}
      <aside className="fixed top-0 right-0 h-full w-[400px] max-w-full z-[901] hud-panel border-l border-white/10 flex flex-col overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-white/5">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-alert-critical">
              {isOnboarding
                ? t("prefs.onboarding_title")
                : t("prefs.title")}
            </h2>
            <button
              onClick={onClose}
              className="text-white/30 hover:text-white/60 transition-colors text-xs font-mono"
            >
              ESC
            </button>
          </div>
          {isOnboarding && (
            <p className="text-[10px] font-mono text-white/40 mt-2 leading-relaxed">
              {t("prefs.onboarding_desc")}
            </p>
          )}
        </div>

        {/* Country Scope */}
        <div className="p-6 border-b border-white/5">
          <label className="text-[9px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-3">
            {t("prefs.country_scope")}
          </label>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_COUNTRIES.map((c) => {
              const active = countries.includes(c);
              return (
                <button
                  key={c}
                  onClick={() => toggleCountry(c)}
                  className={`
                    px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-wider
                    border transition-all duration-150
                    ${
                      active
                        ? "bg-alert-critical/30 border-alert-critical text-alert-critical font-bold"
                        : "bg-transparent border-white/10 text-white/20 hover:border-white/30 hover:text-white/40"
                    }
                  `}
                >
                  {COUNTRY_CODES[c]} — {c}
                </button>
              );
            })}
          </div>
          {countries.length === 0 && (
            <p className="text-[9px] font-mono text-alert-critical/60 mt-2">
              {t("prefs.no_countries")}
            </p>
          )}
        </div>

        {/* Severity Threshold */}
        <div className="p-6 border-b border-white/5">
          <label className="text-[9px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-3">
            {t("prefs.severity_threshold")}
          </label>
          <div className="flex gap-1">
            {SEVERITIES.map((s) => {
              const active = s === severity;
              return (
                <button
                  key={s}
                  onClick={() => setSeverity(s)}
                  className="flex-1 py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150"
                  style={
                    active
                      ? {
                          backgroundColor: `${SEVERITY_COLORS[s]}40`,
                          borderColor: SEVERITY_COLORS[s],
                          color: SEVERITY_COLORS[s],
                          fontWeight: 700,
                        }
                      : {
                          backgroundColor: "transparent",
                          borderColor: "rgba(255,255,255,0.08)",
                          color: "rgba(255,255,255,0.2)",
                        }
                  }
                >
                  {s}
                </button>
              );
            })}
          </div>
        </div>

        {/* Briefing Type */}
        <div className="p-6 border-b border-white/5">
          <label className="text-[9px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-3">
            {t("prefs.briefing_type")}
          </label>
          <div className="flex gap-1">
            {BRIEFING_TYPES.map((b) => {
              const active = b === briefing;
              return (
                <button
                  key={b}
                  onClick={() => setBriefing(b)}
                  className={`
                    flex-1 py-2 text-[9px] font-mono uppercase tracking-wider
                    border transition-all duration-150
                    ${
                      active
                        ? "bg-white/20 border-white/60 text-white font-bold"
                        : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
                    }
                  `}
                >
                  {b}
                </button>
              );
            })}
          </div>
        </div>

        {/* Advanced toggle */}
        <div className="px-6 pt-4">
          <button
            onClick={() => setAdvancedOpen(!advancedOpen)}
            className="text-[9px] font-mono uppercase tracking-[0.15em] text-white/20 hover:text-white/40 transition-colors flex items-center gap-2"
          >
            <span className="text-[8px]">{advancedOpen ? "▼" : "▶"}</span>
            {t("prefs.advanced")}
          </button>
        </div>

        {advancedOpen && (
          <div className="px-6 pb-2 space-y-5 mt-3">
            {/* Risk Tolerance */}
            <div>
              <label className="text-[9px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
                {t("prefs.risk_tolerance")} // α
              </label>
              <input
                type="range"
                min={0.01}
                max={0.2}
                step={0.01}
                value={riskTolerance}
                onChange={(e) => setRiskTolerance(parseFloat(e.target.value))}
                className="w-full accent-alert-critical h-1"
              />
              <div className="flex justify-between mt-1">
                <span className="text-[9px] font-mono text-white/30">
                  {riskTolerance.toFixed(2)}
                </span>
                <span className="text-[9px] font-mono text-white/30">
                  {riskLabel(riskTolerance)}
                </span>
              </div>
            </div>

            {/* Pause Cost */}
            <div>
              <label className="text-[9px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
                {t("prefs.pause_cost")}
              </label>
              <div className="flex gap-1">
                {(["minimal", "moderate", "severe"] as const).map((p) => {
                  const active = p === pauseCost;
                  return (
                    <button
                      key={p}
                      onClick={() => setPauseCost(p)}
                      className={`
                        flex-1 py-2 text-[9px] font-mono uppercase tracking-wider
                        border transition-all duration-150
                        ${
                          active
                            ? "bg-white/20 border-white/60 text-white font-bold"
                            : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
                        }
                      `}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Error */}
        {error && (
          <div className="mx-6 mb-2 px-3 py-2 border border-alert-critical/30 bg-alert-critical-bg">
            <p className="text-[10px] font-mono text-alert-critical">{error}</p>
          </div>
        )}

        {/* Actions */}
        <div className="p-6 border-t border-white/5 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
          >
            {t("prefs.cancel")}
          </button>
          <button
            onClick={handleApply}
            disabled={saving || countries.length === 0}
            className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-alert-critical/20 border border-alert-critical/40 text-alert-critical hover:bg-alert-critical/30 transition-colors disabled:opacity-40"
          >
            {saving ? t("common.loading") : t("prefs.apply")}
          </button>
        </div>
      </aside>
    </>
  );
}
