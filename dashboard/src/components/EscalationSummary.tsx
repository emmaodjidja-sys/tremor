import { useTranslation } from "react-i18next";
import { useAlertStore } from "@/stores/alertStore";
import type { Alert } from "@/lib/types";

interface Props {
  alert: Alert;
}

export function EscalationSummary({ alert }: Props) {
  const { t } = useTranslation();
  const { escalationMap } = useAlertStore();
  const entry = escalationMap.get(alert.id);

  if (!entry) {
    return null;
  }

  const submittedAt = new Date(entry.created_at).toLocaleString();
  const channels = entry.notified_channels;
  const allFailed = channels.length === 0;

  return (
    <div className="mt-4 pt-4 border-t-2 border-alert-elevated/30">
      <div className="rounded-lg p-4 border border-alert-elevated/30 bg-alert-elevated/8">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-2 h-2 rounded-full bg-alert-elevated" />
          <span className="text-[10px] font-mono text-alert-elevated uppercase tracking-[0.2em] font-bold">
            {t("escalation.summary_title")}
          </span>
          {entry.priority === "urgent" && (
            <span className="text-[9px] font-mono text-alert-elevated bg-alert-elevated/20 border border-alert-elevated/40 px-1.5 py-0.5 uppercase tracking-widest font-bold">
              {t("escalation.priority_urgent")}
            </span>
          )}
        </div>
        <p className="text-[13px] font-sans text-white/80 mb-2">{entry.reason}</p>
        <p className="text-[9px] font-mono text-white/40 uppercase tracking-widest mb-2">
          {submittedAt}
        </p>
        {allFailed ? (
          <p className="text-[10px] font-mono text-alert-critical">
            {t("escalation.summary_failed")}
          </p>
        ) : (
          <p className="text-[10px] font-mono text-white/50">
            {t("escalation.summary_channels", { channels: channels.join(" · ").toUpperCase() })}
          </p>
        )}
      </div>
    </div>
  );
}
