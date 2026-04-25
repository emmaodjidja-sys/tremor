import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

export function PipelineHealth() {
  const { t } = useTranslation();
  const [staleDays, setStaleDays] = useState<number | null>(null);

  useEffect(() => {
    const check = async () => {
      try {
        const { data } = await supabase
          .from("pipeline_runs")
          .select("completed_at")
          .not("completed_at", "is", null)
          .order("completed_at", { ascending: false })
          .limit(1)
          .single();

        if (data?.completed_at) {
          const days = Math.floor(
            (Date.now() - new Date(data.completed_at).getTime()) / (1000 * 60 * 60 * 24)
          );
          setStaleDays(days);
        }
      } catch {
        setStaleDays(-1);
      }
    };
    check();
  }, []);

  const isLoading = staleDays === null;
  const isUnknown = staleDays === -1;
  const isStale = staleDays !== null && staleDays > 8;

  if (isLoading) {
    return (
      <div
        className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="w-2 h-2 rounded-full bg-white/15 animate-pulse" />
        <span className="text-white/30">{t("system.pipeline_checking")}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest">
      <div className={`w-2 h-2 rounded-full ${isUnknown ? "bg-white/30" : isStale ? "bg-alert-critical" : "bg-alert-safe"} ${isUnknown ? "" : "animate-pulse"}`} />
      <span className={isUnknown ? "text-white/30" : isStale ? "text-alert-critical" : "text-alert-safe"}>
        {isUnknown ? t("errors.pipeline_unknown") : isStale ? t("system.pipeline_degraded") : t("system.pipeline_healthy")}
      </span>
    </div>
  );
}

export function usePipelineStaleDays(): number | null {
  const [staleDays, setStaleDays] = useState<number | null>(null);
  useEffect(() => {
    const check = async () => {
      const { data } = await supabase
        .from("pipeline_runs")
        .select("completed_at")
        .not("completed_at", "is", null)
        .order("completed_at", { ascending: false })
        .limit(1)
        .single();
      if (data?.completed_at) {
        const days = Math.floor(
          (Date.now() - new Date(data.completed_at).getTime()) / (1000 * 60 * 60 * 24)
        );
        setStaleDays(days);
      }
    };
    check();
  }, []);
  return staleDays;
}
