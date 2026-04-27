import { useTranslation } from "react-i18next";
import type { Alert } from "@/lib/types";
import { useHistoricalHitRate } from "@/hooks/useHistoricalHitRate";

interface Props {
  alert: Alert;
}

export function HistoricalHitRate({ alert }: Props) {
  const { t } = useTranslation();
  const { hitRate, loading, error } = useHistoricalHitRate(alert);

  if (loading) {
    return (
      <div
        className="mt-3 bg-tactical-800 border border-white/10 rounded-lg p-4 animate-pulse"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="h-2 w-24 bg-white/5 rounded mb-3" />
        <div className="h-7 w-32 bg-white/5 rounded mb-2" />
        <div className="h-2 w-40 bg-white/5 rounded" />
      </div>
    );
  }

  if (error || !hitRate) {
    return (
      <div className="mt-3 bg-tactical-800 border border-white/10 rounded-lg p-4">
        <div className="text-[10px] font-mono text-white/30 uppercase tracking-widest mb-1">
          {t("dossier.track_record")}
        </div>
        <p className="text-[12px] font-mono text-white/40">
          {t("dossier.history_error")}
        </p>
      </div>
    );
  }

  const { materialised, resolved, severity } = hitRate;
  const insufficient = resolved === 0;
  const smallSample = resolved > 0 && resolved < 5;
  const pct = resolved > 0 ? Math.round((materialised / resolved) * 100) : null;

  const severityLabel = t(`threshold.${severity}`);

  return (
    <div className="mt-3 bg-tactical-800 border border-white/10 rounded-lg p-4">
      <div className="flex items-baseline justify-between mb-2">
        <div className="text-[10px] font-mono uppercase tracking-widest text-white/40">
          {t("dossier.track_record")}
        </div>
        <div className="text-[9px] font-mono text-white/30 uppercase tracking-wider">
          {t("dossier.severity_cohort", { severity: severityLabel })}
        </div>
      </div>

      {insufficient ? (
        <p className="text-[12px] font-sans text-white/50 leading-snug">
          {t("dossier.no_history_yet")}
        </p>
      ) : (
        <>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-black font-mono">{materialised}</span>
            <span className="text-xl font-mono text-white/30">/ {resolved}</span>
            {pct !== null && (
              <span className="text-sm font-mono text-white/60 ml-1">
                ({pct}%)
              </span>
            )}
          </div>
          <div className="mt-1 text-[11px] font-sans text-white/60">
            {t("dossier.materialised_label")}
          </div>
          {smallSample && (
            <div className="mt-2 text-[9px] font-mono text-alert-elevated/80 uppercase tracking-wider">
              {t("dossier.small_sample", { n: resolved })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
