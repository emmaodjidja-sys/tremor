import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useUserStore } from "@/stores/userStore";
import { useAlertStore } from "@/stores/alertStore";
import { submitAlertEscalation } from "@/lib/auth";
import type { Alert, EscalationPriority, NotificationChannel } from "@/lib/types";

interface Props {
  alert: Alert;
}

const MAX_REASON = 280;

export function EscalationForm({ alert }: Props) {
  const { t } = useTranslation();
  const { user } = useUserStore();
  const { updateAlertStatus, setEscalationData } = useAlertStore();

  const [reason, setReason] = useState("");
  const [priority, setPriority] = useState<EscalationPriority>("standard");
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const trimmed = reason.trim();
  const canSubmit = trimmed.length >= 1 && trimmed.length <= MAX_REASON && !saving;

  async function handleSubmit() {
    if (!user || !canSubmit) return;
    setShowConfirm(false);
    setSaving(true);
    setError(null);

    if (user.id === "demo-user-001") {
      const channels: NotificationChannel[] = ["push", "sms", "email"];
      updateAlertStatus(alert.id, "escalated");
      setEscalationData(alert.id, {
        escalationId: `demo-escalation-${alert.id}`,
        reason: trimmed,
        priority,
        notified_channels: channels,
        created_at: new Date().toISOString(),
      });
      setToast(t("escalation.toast_success", { channels: channels.join(", ") }));
      setTimeout(() => setToast(null), 4000);
      setSaving(false);
      return;
    }

    try {
      const result = await submitAlertEscalation(alert.id, { reason: trimmed, priority });
      updateAlertStatus(alert.id, "escalated");
      setEscalationData(alert.id, {
        escalationId: result.escalation_id,
        reason: trimmed,
        priority,
        notified_channels: result.notified_channels,
        created_at: new Date().toISOString(),
      });
      setToast(
        t("escalation.toast_success", { channels: result.notified_channels.join(", ") || "none" }),
      );
      setTimeout(() => setToast(null), 4000);
    } catch {
      setError(t("errors.escalation_failed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mt-4 pt-4 border-t-2 border-alert-elevated/30">
      {/* Confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-[950] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70" onClick={() => setShowConfirm(false)} />
          <div className="relative z-10 hud-panel border border-white/10 p-6 max-w-sm w-full mx-4">
            <h3 className="font-mono text-xs uppercase tracking-[0.2em] text-white mb-3">
              {t("escalation.confirm_title")}
            </h3>
            <p className="text-[12px] text-white/70 mb-6">
              {t("escalation.confirm_body", {
                district: alert.admin2,
                country: alert.country,
                priority: t(priority === "urgent" ? "escalation.priority_urgent" : "escalation.priority_standard"),
              })}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-white/[0.06] text-white/40 hover:text-white/60 transition-colors"
              >
                {t("escalation.confirm_cancel")}
              </button>
              <button
                onClick={handleSubmit}
                className="flex-1 py-2 text-[10px] font-mono uppercase tracking-widest bg-alert-elevated/20 border border-alert-elevated/40 text-alert-elevated hover:bg-alert-elevated/30 transition-colors"
              >
                {t("escalation.confirm_yes")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="mb-3 px-3 py-2 border border-alert-safe/30 bg-alert-safe/10">
          <p className="text-[10px] font-mono text-alert-safe">{toast}</p>
        </div>
      )}

      {/* Section header */}
      <div className="flex items-center gap-2 mb-4">
        <div className="w-1 h-5 bg-alert-elevated rounded-full" />
        <h3 className="text-xs font-mono font-bold uppercase tracking-[0.15em] text-white/70">
          {t("escalation.title")}
        </h3>
      </div>

      <form
        onSubmit={(e) => { e.preventDefault(); if (canSubmit) setShowConfirm(true); }}
        className="space-y-4"
      >
        {/* Reason */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("escalation.reason_label")}
          </label>
          <div className="relative">
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, MAX_REASON))}
              placeholder={t("escalation.reason_placeholder")}
              maxLength={MAX_REASON}
              className="w-full bg-transparent border border-white/10 px-3 py-2 pr-16 text-[11px] font-mono text-white/70 placeholder:text-white/15 focus:border-alert-elevated/40 focus:outline-none transition-colors"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[9px] font-mono text-white/30">
              {t("escalation.reason_counter", { count: reason.length })}
            </span>
          </div>
        </div>

        {/* Priority */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("escalation.priority_label")}
          </label>
          <div className="grid grid-cols-2 gap-1">
            {(["standard", "urgent"] as const).map((p) => {
              const active = p === priority;
              const urgentActive = active && p === "urgent";
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={`py-2 text-[9px] font-mono uppercase tracking-wider border transition-all duration-150 ${
                    urgentActive
                      ? "bg-alert-elevated/20 border-alert-elevated/60 text-alert-elevated font-bold"
                      : active
                      ? "bg-white/20 border-white/60 text-white font-bold"
                      : "bg-transparent border-white/8 text-white/20 hover:text-white/40"
                  }`}
                >
                  {p === "urgent" ? t("escalation.priority_urgent") : t("escalation.priority_standard")}
                </button>
              );
            })}
          </div>
          <p className="text-[9px] font-mono text-white/30 mt-1">{t("escalation.priority_caption")}</p>
        </div>

        {/* Recipients preview (static for demo) */}
        <div>
          <label className="text-[10px] font-mono uppercase tracking-[0.15em] text-white/30 block mb-2">
            {t("escalation.recipients_heading")}
          </label>
          <ul className="space-y-1 text-[11px] font-mono text-white/60">
            <li>&rsaquo; {t("escalation.recipient_country_director")}</li>
            <li>&rsaquo; {t("escalation.recipient_security_lead")}</li>
            <li>&rsaquo; {t("escalation.recipient_programme_director")}</li>
          </ul>
          <p className="text-[9px] font-mono text-white/30 mt-1">{t("escalation.recipients_via")}</p>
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
          disabled={!canSubmit}
          className="w-full py-3 text-[11px] font-mono font-bold uppercase tracking-widest bg-alert-elevated/20 border border-alert-elevated/40 text-alert-elevated hover:bg-alert-elevated/30 transition-colors disabled:opacity-40"
        >
          {saving ? t("common.loading") : t("escalation.submit")}
        </button>
      </form>
    </div>
  );
}
