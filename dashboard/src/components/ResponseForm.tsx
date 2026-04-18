import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { submitAlertResponse } from "@/lib/auth";
import { OutcomeForm } from "@/components/OutcomeForm";
import type { Alert, ResponseType } from "@/lib/types";

const RESPONSE_TYPES: ResponseType[] = [
  "posture_adjustment",
  "programme_modification",
  "programme_pause",
  "no_action",
];

const RESPONSE_LABELS: Record<ResponseType, string> = {
  posture_adjustment: "Posture Adjustment",
  programme_modification: "Programme Modification",
  programme_pause: "Programme Pause",
  no_action: "No Action",
};

interface Props {
  alert: Alert;
  actions: string[];
}

interface SubmittedResponse {
  response_type: ResponseType;
  action_count: number;
  timestamp: string;
}

export function ResponseForm({ alert, actions }: Props) {
  const { t } = useTranslation();
  const { user } = useUserStore();
  const { updateAlertStatus, setResponseData, responseMap } = useAlertStore();

  const [responseType, setResponseType] = useState<ResponseType>("posture_adjustment");
  const [checkedActions, setCheckedActions] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedResponse | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [editing, setEditing] = useState(false);

  const existingResponse = responseMap.get(alert.id);

  // Already responded — show summary + outcome form (unless editing)
  if ((alert.status === "responded" || submitted) && !editing) {
    const sub = submitted ?? {
      response_type: (existingResponse?.response_type as ResponseType) ?? "no_action",
      action_count: checkedActions.size,
      timestamp: existingResponse?.created_at ?? new Date().toISOString(),
    };
    const submittedAt = new Date(sub.timestamp).getTime();
    const hoursAgo = (Date.now() - submittedAt) / (1000 * 60 * 60);
    const canEdit = hoursAgo < 24;

    return (
      <div className="mt-4 pt-3 border-t border-alert-responded/20">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-alert-responded" />
            <span className="text-[10px] font-mono text-alert-responded uppercase tracking-widest">
              {t("response.submitted")}
            </span>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setResponseType(sub.response_type);
                setEditing(true);
              }}
              className="text-[9px] font-mono text-white/30 hover:text-white/60 uppercase tracking-widest transition-colors"
            >
              {t("response.edit")}
            </button>
          )}
        </div>
        <p className="text-[10px] font-mono text-white/40">
          {RESPONSE_LABELS[sub.response_type]} — {sub.action_count} {t("response.actions_logged")} — {new Date(sub.timestamp).toLocaleTimeString()}
        </p>

        {/* Outcome tracking form */}
        <OutcomeForm
          alertId={alert.id}
          responseId={existingResponse?.responseId ?? null}
        />
      </div>
    );
  }

  function toggleAction(idx: number) {
    setCheckedActions((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function handleSubmit() {
    if (!user) return;
    setShowConfirm(false);
    setSaving(true);
    setError(null);

    const actionsTaken = actions.filter((_, i) => checkedActions.has(i));

    if (user.id === "demo-user-001") {
      updateAlertStatus(alert.id, "responded");
      setResponseData(alert.id, {
        responseId: `demo-response-${alert.id}`,
        response_type: responseType,
        created_at: new Date().toISOString(),
      });
      setSubmitted({
        response_type: responseType,
        action_count: actionsTaken.length,
        timestamp: new Date().toISOString(),
      });
      setSaving(false);
      return;
    }

    try {
      await submitAlertResponse(alert.id, user.id, {
        response_type: responseType,
        actions_taken: actionsTaken,
        notes: notes || null,
      });
      updateAlertStatus(alert.id, "responded");
      setSubmitted({
        response_type: responseType,
        action_count: actionsTaken.length,
        timestamp: new Date().toISOString(),
      });
    } catch {
      setError(t("errors.response_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t-2 border-alert-critical/30">
      {/* Confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[950] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowConfirm(false)} />
          <div className="relative z-10 hud-panel border border-white/10 p-6 max-w-sm w-full mx-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
              {t("response.confirm_title")}
            </h3>
            <p className="text-[12px] text-white/70 mb-6">
              {t("response.confirm_body", {
                type: RESPONSE_LABELS[responseType],
                district: alert.admin2,
                country: alert.country,
              })}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
              >
                {t("response.confirm_cancel")}
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-alert-critical/20 border border-alert-critical/40 text-alert-critical hover:bg-alert-critical/30 transition-colors"
              >
                {t("response.confirm_yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section header — prominent */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-alert-critical rounded-full" />
        <h3 className="text-xs font-mono font-bold uppercase tracking-[0.15em] text-white/70">
          {t("response.title")}
        </h3>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); setShowConfirm(true); }} className="space-y-4">
        {/* Response type */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("response.type_label")}
          </label>
          <div className="grid grid-cols-2 gap-1">
            {RESPONSE_TYPES.map((rt) => {
              const active = rt === responseType;
              return (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setResponseType(rt)}
                  className={`
                    py-2 text-[9px] font-mono uppercase tracking-wider
                    border transition-all duration-150
                    ${
                      active
                        ? "bg-white/20 border-white/60 text-white font-bold"
                        : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
                    }
                  `}
                >
                  {RESPONSE_LABELS[rt]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions taken */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("response.actions_label")}
          </label>
          <div className="space-y-1.5">
            {actions.map((action, i) => (
              <button
                key={i}
                type="button"
                onClick={() => toggleAction(i)}
                className={`
                  w-full text-left px-3 py-2 text-[10px] font-mono
                  border transition-all duration-150 flex items-start gap-2
                  ${
                    checkedActions.has(i)
                      ? "bg-alert-safe/10 border-alert-safe/30 text-white/80"
                      : "bg-transparent border-white/8 text-white/30 hover:text-white/50"
                  }
                `}
              >
                <span className="mt-0.5 flex-shrink-0">
                  {checkedActions.has(i) ? "+" : "-"}
                </span>
                <span>{action}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("response.notes_label")}
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("response.notes_placeholder")}
            className="w-full bg-transparent border border-white/10 px-3 py-2 text-[11px] font-mono text-white/70 placeholder:text-white/15 focus:border-white/30 focus:outline-none transition-colors"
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
          type="submit"
          disabled={saving}
          className="w-full py-3 text-[11px] font-mono font-bold uppercase tracking-widest bg-alert-critical/20 border border-alert-critical/40 text-alert-critical hover:bg-alert-critical/30 transition-colors disabled:opacity-40"
        >
          {saving ? t("common.loading") : t("response.submit")}
        </button>
      </form>
    </div>
  );
}
