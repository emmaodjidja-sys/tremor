import { useTranslation } from "react-i18next";
import type { FunctionTag } from "@/lib/types";

const TAG_STYLES: Record<FunctionTag, { bg: string; border: string; text: string }> = {
  STRATEGIC: {
    bg: "bg-severity-critical/10",
    border: "border-severity-critical/30",
    text: "text-severity-critical",
  },
  CONCURRENT: {
    bg: "bg-tremor-gold/10",
    border: "border-tremor-gold/30",
    text: "text-tremor-gold",
  },
  PROSPECTIVE: {
    bg: "bg-tremor-cool/10",
    border: "border-tremor-cool/30",
    text: "text-tremor-cool",
  },
};

interface Props {
  functionTag: FunctionTag | null;
}

export function DecisionBrief({ functionTag }: Props) {
  const { t } = useTranslation();

  if (!functionTag) return null;

  const style = TAG_STYLES[functionTag];
  const tagLower = functionTag.toLowerCase();
  const labelKey = `alert_detail.${tagLower}_label` as const;
  const descKey = `alert_detail.${tagLower}_desc` as const;
  const actionsKey = `alert_detail.${tagLower}_actions` as const;

  const actionsRaw = t(actionsKey);
  const actions = actionsRaw ? actionsRaw.split("|") : [];

  return (
    <div className={`p-4 border rounded-panel ${style.bg} ${style.border}`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-[var(--tremor-text-muted)]">
          {t("alert_detail.function_tag")}
        </span>
        <span className={`text-xs font-mono font-medium ${style.text}`}>
          {t(labelKey)}
        </span>
      </div>

      <div className="mb-3">
        <p className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase mb-1">
          {t("alert_detail.operational_meaning")}
        </p>
        <p className="text-sm text-[var(--tremor-text)]">
          {t(descKey)}
        </p>
      </div>

      {actions.length > 0 && (
        <div>
          <p className="text-[10px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase mb-1.5">
            {t("alert_detail.recommended_actions")}
          </p>
          <ul className="space-y-1">
            {actions.map((action) => (
              <li key={action} className="flex items-start gap-2">
                <span className="mt-1.5 w-1 h-1 rounded-full bg-[var(--tremor-text-muted)] flex-shrink-0" />
                <span className="text-xs text-[var(--tremor-text)]">{action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
