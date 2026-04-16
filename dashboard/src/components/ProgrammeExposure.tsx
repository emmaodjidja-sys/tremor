import { useTranslation } from "react-i18next";
import { useProgrammePresence } from "@/hooks/useProgrammePresence";

interface Props {
  country: string;
  admin2: string;
  geoKey: string;
}

export function ProgrammeExposure({ country, admin2, geoKey }: Props) {
  const { t } = useTranslation();
  const { programmes, totalBeneficiaries, loading } = useProgrammePresence(country, admin2, geoKey);

  if (loading) {
    return (
      <div className="space-y-2">
        <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
          {t("programme.title")}
        </h3>
        <div className="h-16 bg-tactical-800 border border-white/5 rounded animate-pulse" />
      </div>
    );
  }

  if (programmes.length === 0) {
    return (
      <div className="space-y-2">
        <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
          {t("programme.title")}
        </h3>
        <p className="text-[10px] font-mono text-white/20">{t("programme.no_presence")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <i className="fas fa-users text-white/30 text-xs" />
          <h3 className="font-mono text-[10px] text-white/50 uppercase tracking-[0.2em]">
            {t("programme.title")}
          </h3>
        </div>
        <span className="text-[9px] font-mono text-white/30">
          {t("programme.count", { count: programmes.length })}
        </span>
      </div>

      <div className="bg-alert-critical-bg border border-alert-critical/20 rounded-lg p-3 flex items-center justify-between">
        <span className="text-[10px] font-mono uppercase tracking-widest text-alert-critical/70">
          {t("programme.total_beneficiaries")}
        </span>
        <span className="text-2xl font-black font-mono text-alert-critical">
          {totalBeneficiaries.toLocaleString()}
        </span>
      </div>

      <div className="space-y-1.5">
        {programmes.map((p) => (
          <div
            key={p.id}
            className="bg-tactical-800 border border-white/5 rounded p-2.5 flex items-center justify-between"
          >
            <div>
              <span className="text-[11px] font-medium text-white/80">{p.grantee_name}</span>
              {p.programme_type && (
                <span className="ml-2 text-[9px] font-mono uppercase tracking-wider text-white/30 border border-white/10 px-1.5 py-0.5">
                  {p.programme_type}
                </span>
              )}
            </div>
            <span className="text-sm font-black font-mono text-white/60">
              {p.beneficiary_count?.toLocaleString() ?? "--"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
