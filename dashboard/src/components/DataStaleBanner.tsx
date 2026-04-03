import { useTranslation } from "react-i18next";
import { usePipelineStaleDays } from "./PipelineHealth";

export function DataStaleBanner() {
  const { t } = useTranslation();
  const staleDays = usePipelineStaleDays();

  if (staleDays === null || staleDays <= 8) return null;

  return (
    <div className="px-4 py-2 bg-traffic-amber/10 border-b border-traffic-amber/20 text-xs text-traffic-amber">
      {t("dashboard.stale_banner", { days: staleDays })}
    </div>
  );
}
