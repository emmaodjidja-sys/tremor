import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { submitAlertResponse } from "@/lib/auth";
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
  const { updateAlertStatus } = useAlertStore();

  const [open, setOpen] = useState(false);
  const [responseType, setResponseType] = useState<ResponseType>("posture_adjustment");
  const [checkedActions, setCheckedActions] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedResponse | null>(null);

  if (alert.status === "responded" && !submitted) {
    return (
      <div className="mt-4 pt-3 border-t border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-alert-safe" />
          <span className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
            {t("response.already_responded")}
          </span>
        </div>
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
    setSaving(true);

    const actionsTaken = actions.filter((_, i) => checkedActions.has(i));

    if (user.id === "demo-user-001") {
      updateAlertStatus(alert.id, "responded");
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
      // Stay open so user can retry
    } finally {
      setSaving(false);
    }
  }

  if (submitted) {
    return (
      <div className="mt-4 pt-3 border-t border-alert-safe/20">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-2 h-2 rounded-full bg-alert-safe" />
          <span className="text-[10px] font-mono text-alert-safe uppercase tracking-widest">
            {t("response.submitted")}
          </span>
        </div>
        <p className="text-[10px] font-mono text-white/40">
          {RESPONSE_LABELS[submitted.response_type]} — {submitted.action_count} {t("response.actions_logged")} — {new Date(submitted.timestamp).toLocaleTimeString()}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-4 pt-3 border-t border-white/5">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-white/30 hover:text-white/50 transition-colors w-full"
      >
        <span className="text-[8px]">{open ? "▼" : "▶"}</span>
        {t("response.title")}
      </button>

      {open && (
        <div className="mt-4 space-y-4">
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

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="w-full py-2.5 text-[10px] font-mono uppercase tracking-widest bg-alert-safe/20 border border-alert-safe/40 text-alert-safe hover:bg-alert-safe/30 transition-colors disabled:opacity-40"
          >
            {saving ? t("common.loading") : t("response.submit")}
          </button>
        </div>
      )}
    </div>
  );
}
