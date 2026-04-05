import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

export function PipelineHealth() {
  const { t } = useTranslation();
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

  const isStale = staleDays !== null && staleDays > 8;

  return (
    <div className="flex items-center space-x-2 text-[10px] font-mono uppercase tracking-widest">
      <div className={`w-2 h-2 rounded-full ${isStale ? "bg-alert-critical" : "bg-alert-safe"} animate-pulse`} />
      <span className={isStale ? "text-alert-critical" : "text-alert-safe"}>
        {isStale ? t("system.pipeline_degraded") : t("system.pipeline_healthy")}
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
