import { describe, it, expect, beforeEach } from "vitest";
import { useAlertStore } from "@/stores/alertStore";
import type { Alert } from "@/lib/types";

function makeAlert(overrides: Partial<Alert>): Alert {
  return {
    id: crypto.randomUUID(),
    geo_key: "BF-Centre",
    admin2: "Ouagadougou",
    admin1: "Centre",
    country: "Burkina Faso",
    region: "Central Sahel",
    composite_types: 3,
    composite_types_list: ["Armed clash", "Attack", "Remote explosive/landmine/IED"],
    baseline_multiplier: 2.5,
    surprise_score: 0.6,
    is_novel: false,
    severity: "elevated",
    empirical_probability: 0.03,
    spillover_districts: [],
    detected_week: "2026-W13",
    detected_at: "2026-03-30T00:00:00Z",
    expires_at: "2026-04-13T00:00:00Z",
    status: "active",
    function_tag: "PROSPECTIVE",
    pipeline_run_id: null,
    created_at: "2026-03-30T00:00:00Z",
    ...overrides,
  };
}

describe("alertStore", () => {
  beforeEach(() => {
    useAlertStore.setState({ alerts: [], selectedAlertId: null });
  });

  it("sorts alerts by severity: critical first", () => {
    const alerts = [
      makeAlert({ severity: "watch" }),
      makeAlert({ severity: "critical" }),
      makeAlert({ severity: "elevated" }),
      makeAlert({ severity: "high" }),
    ];

    useAlertStore.getState().setAlerts(alerts);
    const sorted = useAlertStore.getState().sortedAlerts();

    expect(sorted.map((a) => a.severity)).toEqual([
      "critical",
      "high",
      "elevated",
      "watch",
    ]);
  });

  it("filters out expired alerts and keeps active before responded", () => {
    const alerts = [
      makeAlert({ status: "responded" }),
      makeAlert({ status: "expired" }),
      makeAlert({ status: "active" }),
    ];

    useAlertStore.getState().setAlerts(alerts);
    const sorted = useAlertStore.getState().sortedAlerts();

    expect(sorted.map((a) => a.status)).toEqual(["active", "responded"]);
  });

  it("addAlert deduplicates by id", () => {
    const alert = makeAlert({});
    useAlertStore.getState().setAlerts([alert]);
    useAlertStore.getState().addAlert({ ...alert, severity: "critical" });

    const { alerts } = useAlertStore.getState();
    expect(alerts.length).toBe(1);
    expect(alerts[0].severity).toBe("critical");
  });
});
