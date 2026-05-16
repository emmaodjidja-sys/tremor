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
    useAlertStore.setState({ alerts: [], selectedAlertId: null, escalationMap: new Map() });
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

  it("setEscalationData stores escalation by alert id", () => {
    const alert = makeAlert({});
    useAlertStore.getState().setAlerts([alert]);
    useAlertStore.getState().setEscalationData(alert.id, {
      escalationId: "esc-1",
      reason: "Beneficiary impact exceeds my authority",
      priority: "urgent",
      notified_channels: ["push", "sms", "email"],
      created_at: "2026-05-16T12:00:00Z",
    });

    const entry = useAlertStore.getState().escalationMap.get(alert.id);
    expect(entry?.escalationId).toBe("esc-1");
    expect(entry?.priority).toBe("urgent");
    expect(entry?.notified_channels).toEqual(["push", "sms", "email"]);
  });

  it("sortedAlerts() includes escalated alerts", () => {
    const alerts = [
      makeAlert({ status: "escalated", severity: "elevated" }),
      makeAlert({ status: "active", severity: "high" }),
      makeAlert({ status: "responded", severity: "critical" }),
    ];

    useAlertStore.getState().setAlerts(alerts);
    const sorted = useAlertStore.getState().sortedAlerts();

    expect(sorted.map((a) => a.status).sort()).toEqual(
      ["active", "escalated", "responded"].sort(),
    );
  });

  it("sortedAlerts() ranks escalated above active above responded", () => {
    const alerts = [
      makeAlert({ status: "responded", severity: "critical" }),
      makeAlert({ status: "active", severity: "watch" }),
      makeAlert({ status: "escalated", severity: "elevated" }),
    ];

    useAlertStore.getState().setAlerts(alerts);
    const sorted = useAlertStore.getState().sortedAlerts();

    expect(sorted.map((a) => a.status)).toEqual([
      "escalated",
      "active",
      "responded",
    ]);
  });
});
