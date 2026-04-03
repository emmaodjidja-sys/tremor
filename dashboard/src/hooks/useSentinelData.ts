import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useUserStore } from "@/stores/userStore";
import type { SentinelObservation } from "@/lib/types";

interface SentinelAggregate {
  observation_type: string;
  count: number;
  latest: string;
}

export function useSentinelData() {
  const { preferences } = useUserStore();
  const [observations, setObservations] = useState<SentinelObservation[]>([]);
  const [aggregates, setAggregates] = useState<SentinelAggregate[]>([]);

  useEffect(() => {
    if (!preferences?.countries.length) return;

    const fetchSentinel = async () => {
      const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const { data } = await supabase
        .from("sentinel_observations")
        .select("*")
        .in("country", preferences.countries)
        .gte("observed_at", since)
        .order("observed_at", { ascending: false })
        .limit(100);

      if (data) {
        const obs = data as SentinelObservation[];
        setObservations(obs);

        const counts = new Map<string, { count: number; latest: string }>();
        for (const o of obs) {
          const existing = counts.get(o.observation_type);
          if (existing) {
            existing.count++;
            if (o.observed_at > existing.latest) existing.latest = o.observed_at;
          } else {
            counts.set(o.observation_type, { count: 1, latest: o.observed_at });
          }
        }

        setAggregates(
          Array.from(counts.entries())
            .map(([type, { count, latest }]) => ({ observation_type: type, count, latest }))
            .sort((a, b) => b.count - a.count)
        );
      }
    };

    fetchSentinel();
  }, [preferences?.countries]);

  return { observations, aggregates };
}
