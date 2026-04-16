import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { updateAlertOutcome } from "@/lib/auth";

interface Props {
  alertId: string;
  responseId: string | null;
}

const VIOLENCE_OUTCOMES = [
  "materialised",
  "did_not_materialise",
  "too_early",
  "undetermined",
] as const;

const CONTAMINATION_OPTIONS = [
  "clean",
  "intervention_present",
  "undetermined",
] as const;

export function OutcomeForm({ alertId, responseId }: Props) {
  const { t } = useTranslation();
  const { user } = useUserStore();
  const { setOutcomeData, outcomeMap } = useAlertStore();

  const existing = outcomeMap.get(alertId);
  const alreadyRecorded = existing?.response_complete_at != null;

  const [violenceOutcome, setViolenceOutcome] = useState<typeof VIOLENCE_OUTCOMES[number]>("undetermined");
  const [contamination, setContamination] = useState<typeof CONTAMINATION_OPTIONS[number]>("undetermined");
  const [beneficiaryImpact, setBeneficiaryImpact] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (alreadyRecorded || submitted) {
    const outcomeLabel = existing?.violence_outcome
      ? t(`outcome.${existing.violence_outcome}`)
      : t(`outcome.${violenceOutcome}`);
    const date = existing?.response_complete_at
      ? new Date(existing.response_complete_at).toLocaleTimeString()
      : new Date().toLocaleTimeString();
    return (
      <div className="mt-3 pt-3 border-t border-alert-responded/20">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-alert-responded" />
          <span className="text-[10px] font-mono text-alert-responded uppercase tracking-widest">
            {t("outcome.submitted")}
          </span>
        </div>
        <p className="text-[10px] font-mono text-white/40">
          {outcomeLabel} — {beneficiaryImpact.toLocaleString()} {t("programme.total_beneficiaries").toLowerCase()} — {date}
        </p>
      </div>
    );
  }

  async function handleSubmit() {
    setSaving(true);
    setError(null);

    if (user?.id === "demo-user-001") {
      setOutcomeData(alertId, {
        violence_outcome: violenceOutcome,
        response_complete_at: new Date().toISOString(),
      });
      setSubmitted(true);
      setSaving(false);
      return;
    }

    if (!responseId) {
      setError(t("errors.outcome_failed"));
      setSaving(false);
      return;
    }

    try {
      await updateAlertOutcome(responseId, {
        violence_outcome: violenceOutcome,
        outcome_contamination: contamination,
        beneficiary_impact: beneficiaryImpact,
      });
      setOutcomeData(alertId, {
        violence_outcome: violenceOutcome,
        response_complete_at: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch {
      setError(t("errors.outcome_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-3 pt-3 border-t border-white/8 space-y-4">
      <h4 className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/40">
        {t("outcome.title")}
      </h4>

      {/* Violence Outcome */}
      <div>
        <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
          {t("outcome.violence_outcome_label")}
        </label>
        <div className="grid grid-cols-2 gap-1">
          {VIOLENCE_OUTCOMES.map((vo) => (
            <button
              key={vo}
              type="button"
              onClick={() => setViolenceOutcome(vo)}
              className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
                vo === violenceOutcome
                  ? "bg-white/20 border-white/60 text-white font-bold"
                  : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
              }`}
            >
              {t(`outcome.${vo}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Contamination */}
      <div>
        <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
          {t("outcome.contamination_label")}
        </label>
        <div className="grid grid-cols-3 gap-1">
          {CONTAMINATION_OPTIONS.map((co) => (
            <button
              key={co}
              type="button"
              onClick={() => setContamination(co)}
              className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
                co === contamination
                  ? "bg-white/20 border-white/60 text-white font-bold"
                  : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
              }`}
            >
              {t(`outcome.${co === "undetermined" ? "contamination_undetermined" : co}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Beneficiary Impact */}
      <div>
        <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
          {t("outcome.beneficiary_label")}
        </label>
        <input
          type="number"
          min={0}
          value={beneficiaryImpact}
          onChange={(e) => setBeneficiaryImpact(Math.max(0, parseInt(e.target.value) || 0))}
          className="w-full bg-transparent border border-white/10 px-3 py-2 text-[11px] font-mono text-white/70 focus:border-white/30 focus:outline-none transition-colors"
        />
      </div>

      {/* Error */}
      {error && (
        <div className="px-3 py-2 border border-alert-critical/30 bg-alert-critical-bg">
          <p className="text-[10px] font-mono text-alert-critical">{error}</p>
        </div>
      )}

      {/* Submit */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={saving}
        className="w-full py-2.5 text-[10px] font-mono uppercase tracking-widest bg-alert-responded/20 border border-alert-responded/40 text-alert-responded hover:bg-alert-responded/30 transition-colors disabled:opacity-40"
      >
        {saving ? t("common.loading") : t("outcome.submit")}
      </button>
    </div>
  );
}
