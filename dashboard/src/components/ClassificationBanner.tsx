import { useTranslation } from "react-i18next";

export function ClassificationBanner() {
  const { t } = useTranslation();

  return (
    <div className="h-5 bg-alert-safe/10 flex items-center justify-center z-[9999] border-b border-alert-safe/20">
      <span className="text-[9px] font-mono font-bold tracking-[0.3em] text-alert-safe uppercase">
        {t("system.classification_banner")}
      </span>
    </div>
  );
}
