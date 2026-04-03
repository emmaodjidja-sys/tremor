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
          (Date.now() - new Date(data.completed_at).getTime()) /
            (1000 * 60 * 60 * 24)
        );
        setStaleDays(days);
      }
    };

    check();
  }, []);

  const isStale = staleDays !== null && staleDays > 8;
  const dotColor = staleDays === null
    ? "bg-[var(--tremor-text-muted)]"
    : isStale
    ? "bg-traffic-red"
    : "bg-traffic-green";

  return (
    <div className="flex items-center gap-1.5 text-xs text-[var(--tremor-text-muted)]">
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
      <span>{isStale ? t("nav.pipeline_stale") : t("nav.pipeline_healthy")}</span>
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
          (Date.now() - new Date(data.completed_at).getTime()) /
            (1000 * 60 * 60 * 24)
        );
        setStaleDays(days);
      }
    };

    check();
  }, []);

  return staleDays;
}
