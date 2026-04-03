import { describe, it, expect } from "vitest";
import type { TrafficLight } from "@/lib/types";

// Pure function extracted from the hook logic for testing
function computeTrafficLight(
  empiricalProb: number | null,
  riskTolerance: number,
  fieldStaff: number
): TrafficLight {
  if (empiricalProb === null || empiricalProb === undefined) {
    return { color: "AMBER", note: "Calibration data not yet available" };
  }

  const expectedIncidents = empiricalProb * fieldStaff * 5;

  if (expectedIncidents < riskTolerance) {
    return { color: "GREEN", note: "Estimated risk within your stated tolerance" };
  }
  if (expectedIncidents < riskTolerance * 2) {
    return { color: "AMBER", note: "Estimated risk exceeds your threshold — review posture" };
  }
  return {
    color: "RED",
    note: "Risk substantially exceeds your threshold — consider pausing operations",
  };
}

describe("computeTrafficLight", () => {
  it("returns AMBER when empirical probability is null (M19)", () => {
    const result = computeTrafficLight(null, 0.05, 5);
    expect(result.color).toBe("AMBER");
  });

  it("returns GREEN when expected incidents below risk tolerance", () => {
    // expected = 0.001 * 5 * 5 = 0.025, tolerance = 0.05
    const result = computeTrafficLight(0.001, 0.05, 5);
    expect(result.color).toBe("GREEN");
  });

  it("returns AMBER when expected incidents between 1x and 2x tolerance", () => {
    // expected = 0.003 * 5 * 5 = 0.075, tolerance = 0.05, 2x = 0.10
    const result = computeTrafficLight(0.003, 0.05, 5);
    expect(result.color).toBe("AMBER");
  });

  it("returns RED when expected incidents >= 2x tolerance", () => {
    // expected = 0.01 * 5 * 5 = 0.25, tolerance = 0.05, 2x = 0.10
    const result = computeTrafficLight(0.01, 0.05, 5);
    expect(result.color).toBe("RED");
  });

  it("personalizes by field staff count", () => {
    // Same probability, more staff = higher expected incidents
    // expected = 0.003 * 10 * 5 = 0.15, tolerance = 0.05, 2x = 0.10
    const result = computeTrafficLight(0.003, 0.05, 10);
    expect(result.color).toBe("RED");
  });

  it("personalizes by risk tolerance", () => {
    // Same expected incidents, higher tolerance = GREEN
    // expected = 0.003 * 5 * 5 = 0.075, tolerance = 0.10
    const result = computeTrafficLight(0.003, 0.10, 5);
    expect(result.color).toBe("GREEN");
  });
});
