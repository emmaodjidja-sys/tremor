import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useUserStore } from "@/stores/userStore";
import type { Severity } from "@/lib/types";

const COUNTRIES = [
  "Burkina Faso", "Mali", "Niger",
  "Nigeria", "Cameroon", "Chad",
  "Togo", "Benin", "Ghana", "Ivory Coast",
  "Mauritania", "Senegal", "Guinea",
];

const THRESHOLDS: { value: Severity; labelKey: string; descKey: string; scenarioKey: string }[] = [
  { value: "watch", labelKey: "threshold.watch", descKey: "threshold.watch_desc", scenarioKey: "threshold.watch_scenario" },
  { value: "elevated", labelKey: "threshold.elevated", descKey: "threshold.elevated_desc", scenarioKey: "threshold.elevated_scenario" },
  { value: "high", labelKey: "threshold.high", descKey: "threshold.high_desc", scenarioKey: "threshold.high_scenario" },
  { value: "critical", labelKey: "threshold.critical", descKey: "threshold.critical_desc", scenarioKey: "threshold.critical_scenario" },
];

export function Onboarding() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, setPreferences, preferences } = useUserStore();

  const [step, setStep] = useState(0);
  const [selectedCountries, setSelectedCountries] = useState<string[]>(
    preferences?.countries || []
  );
  const [threshold, setThreshold] = useState<Severity>(
    preferences?.severity_threshold || "elevated"
  );
  const [saving, setSaving] = useState(false);

  function toggleCountry(country: string) {
    setSelectedCountries((prev) =>
      prev.includes(country)
        ? prev.filter((c) => c !== country)
        : [...prev, country]
    );
  }

  async function finish() {
    if (!user) return;
    setSaving(true);

    const { data: prefs } = await supabase
      .from("user_preferences")
      .upsert({
        user_id: user.id,
        countries: selectedCountries,
        severity_threshold: threshold,
      })
      .select()
      .single();

    await supabase
      .from("users")
      .update({ onboarding_complete: true })
      .eq("id", user.id);

    if (prefs) setPreferences(prefs);
    navigate("/", { replace: true });
  }

  async function skip() {
    if (!user) return;
    await supabase
      .from("users")
      .update({ onboarding_complete: true })
      .eq("id", user.id);
    navigate("/", { replace: true });
  }

  const steps = [
    // Step 1: What TREMOR detects
    <div key="step1" className="space-y-4">
      <h2 className="font-serif text-lg text-[var(--tremor-text)]">
        {t("onboarding.step1_title")}
      </h2>
      <p className="text-sm text-[var(--tremor-text-muted)] leading-relaxed">
        {t("onboarding.step1_body")}
      </p>
    </div>,

    // Step 2: Set scope
    <div key="step2" className="space-y-4">
      <h2 className="font-serif text-lg text-[var(--tremor-text)]">
        {t("onboarding.step2_title")}
      </h2>
      <p className="text-sm text-[var(--tremor-text-muted)]">
        {t("onboarding.step2_body")}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {COUNTRIES.map((country) => (
          <button
            key={country}
            type="button"
            onClick={() => toggleCountry(country)}
            className={`px-3 py-2 text-xs text-left border rounded-panel transition-colors duration-150 ${
              selectedCountries.includes(country)
                ? "bg-tremor-warm/10 border-tremor-warm text-tremor-warm"
                : "bg-[var(--tremor-bg-alt)] border-[var(--tremor-border)] text-[var(--tremor-text-muted)]"
            }`}
          >
            {country}
          </button>
        ))}
      </div>
    </div>,

    // Step 3: Set threshold
    <div key="step3" className="space-y-4">
      <h2 className="font-serif text-lg text-[var(--tremor-text)]">
        {t("onboarding.step3_title")}
      </h2>
      <p className="text-sm text-[var(--tremor-text-muted)]">
        {t("onboarding.step3_body")}
      </p>
      <div className="space-y-2">
        {THRESHOLDS.map(({ value, labelKey, descKey, scenarioKey }) => (
          <button
            key={value}
            type="button"
            onClick={() => setThreshold(value)}
            className={`w-full px-4 py-3 text-left border rounded-panel transition-colors duration-150 ${
              threshold === value
                ? "bg-tremor-warm/10 border-tremor-warm"
                : "bg-[var(--tremor-bg-alt)] border-[var(--tremor-border)]"
            }`}
          >
            <span className="text-sm font-medium text-[var(--tremor-text)]">
              {t(labelKey)}
            </span>
            <p className="mt-1 text-xs text-[var(--tremor-text-muted)]">
              {t(descKey)}
            </p>
            <p className="mt-1 text-xs italic text-[var(--tremor-text-muted)] opacity-75">
              {t(scenarioKey)}
            </p>
          </button>
        ))}
      </div>
    </div>,

    // Step 4: First look — guided tour
    <div key="step4" className="space-y-4">
      <h2 className="font-serif text-lg text-[var(--tremor-text)]">
        {t("onboarding.step4_title")}
      </h2>
      <p className="text-sm text-[var(--tremor-text-muted)]">
        {t("onboarding.step4_body")}
      </p>
      <div className="space-y-3">
        {(["strategic", "concurrent", "prospective"] as const).map((tag) => {
          const colors = {
            strategic: "bg-severity-critical/10 border-severity-critical text-severity-critical",
            concurrent: "bg-tremor-gold/10 border-tremor-gold text-tremor-gold",
            prospective: "bg-tremor-cool/10 border-tremor-cool text-tremor-cool",
          };
          const mutedColors = {
            strategic: "text-severity-critical/70",
            concurrent: "text-tremor-gold/70",
            prospective: "text-tremor-cool/70",
          };
          return (
            <div
              key={tag}
              className={`px-4 py-3 border rounded-panel ${colors[tag]}`}
            >
              <span className="text-xs font-mono font-medium uppercase">
                {t(`onboarding.step4_${tag}`)}
              </span>
              <p className={`mt-1 text-xs ${mutedColors[tag]}`}>
                {t(`onboarding.step4_${tag}_desc`)}
              </p>
              <p className="mt-1.5 text-[11px] italic text-[var(--tremor-text-muted)]">
                {t(`onboarding.step4_${tag}_detail`)}
              </p>
            </div>
          );
        })}
      </div>
    </div>,
  ];

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--tremor-bg)] px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Progress dots */}
        <div className="flex justify-center gap-2">
          {steps.map((_, i) => (
            <div
              key={i}
              className={`w-2 h-2 rounded-full transition-colors duration-150 ${
                i === step ? "bg-tremor-warm" : "bg-[var(--tremor-border)]"
              }`}
            />
          ))}
        </div>

        {/* Content */}
        <div className="bg-[var(--tremor-bg-card)] border border-[var(--tremor-border)] rounded-panel p-8">
          {steps[step]}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={skip}
            className="text-xs text-[var(--tremor-text-muted)] hover:text-[var(--tremor-text)] transition-colors duration-150"
          >
            {t("onboarding.skip")}
          </button>

          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 text-xs border border-[var(--tremor-border)] text-[var(--tremor-text-muted)] rounded-panel transition-colors duration-150"
              >
                {t("onboarding.back")}
              </button>
            )}

            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="px-4 py-2 text-xs bg-tremor-warm text-white rounded-panel transition-opacity duration-150"
              >
                {t("onboarding.next")}
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                disabled={saving}
                className="px-4 py-2 text-xs bg-tremor-warm text-white rounded-panel disabled:opacity-50 transition-opacity duration-150"
              >
                {saving ? t("common.loading") : t("onboarding.finish")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
