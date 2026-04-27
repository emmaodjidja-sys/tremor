import type { Severity } from "./types";

export const DEMO_HISTORICAL_HITRATE: Record<
  Severity,
  { materialised: number; resolved: number }
> = {
  critical: { materialised: 3, resolved: 4 },
  high: { materialised: 5, resolved: 8 },
  elevated: { materialised: 2, resolved: 6 },
  watch: { materialised: 0, resolved: 3 },
};
