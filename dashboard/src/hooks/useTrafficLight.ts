import { useMemo } from "react";
import { useUserStore } from "@/stores/userStore";
import type { Alert, TrafficLight } from "@/lib/types";

export function useTrafficLight(alert: Alert): TrafficLight {
  const { preferences } = useUserStore();

  return useMemo(() => {
    const riskTolerance = preferences?.risk_tolerance ?? 0.05;
    const fieldStaff = preferences?.field_staff_per_district ?? 5;

    if (
      alert.empirical_probability === null ||
      alert.empirical_probability === undefined
    ) {
      return {
        color: "AMBER" as const,
        note: "Calibration data not yet available",
      };
    }

    const expectedIncidents =
      alert.empirical_probability * fieldStaff * 5;

    if (expectedIncidents < riskTolerance) {
      return {
        color: "GREEN" as const,
        note: "Estimated risk within your stated tolerance",
      };
    }
    if (expectedIncidents < riskTolerance * 2) {
      return {
        color: "AMBER" as const,
        note: "Estimated risk exceeds your threshold — review posture",
      };
    }
    return {
      color: "RED" as const,
      note: "Risk substantially exceeds your threshold — consider pausing operations",
    };
  }, [alert.empirical_probability, preferences?.risk_tolerance, preferences?.field_staff_per_district]);
}
