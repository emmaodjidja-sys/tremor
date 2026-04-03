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
  const labelKey = `alert_detail.${functionTag.toLowerCase()}_label` as const;
  const descKey = `alert_detail.${functionTag.toLowerCase()}_desc` as const;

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
      <p className="text-sm text-[var(--tremor-text)]">
        {t(descKey)}
      </p>
    </div>
  );
}
