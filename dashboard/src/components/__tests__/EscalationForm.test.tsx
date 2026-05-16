import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { EscalationForm } from "@/components/EscalationForm";
import { useAlertStore } from "@/stores/alertStore";
import { useUserStore } from "@/stores/userStore";
import type { Alert } from "@/lib/types";

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (k: string, opts?: Record<string, unknown>) =>
      opts ? `${k}:${JSON.stringify(opts)}` : k,
  }),
}));

vi.mock("@/lib/auth", () => ({
  submitAlertEscalation: vi.fn(async () => ({
    escalation_id: "esc-1",
    notified_channels: ["push", "email"],
  })),
}));

function makeAlert(overrides: Partial<Alert> = {}): Alert {
  return {
    id: "a1",
    geo_key: "BF-Sahel-Soum",
    admin2: "Soum",
    admin1: "Sahel",
    country: "Burkina Faso",
    region: "Central Sahel",
    composite_types: 5,
    composite_types_list: [],
    baseline_multiplier: 4.2,
    surprise_score: 0.87,
    is_novel: true,
    severity: "critical",
    empirical_probability: 0.018,
    spillover_districts: [],
    detected_week: "2026-W19",
    detected_at: "2026-05-10T00:00:00Z",
    expires_at: "2026-05-24T00:00:00Z",
    status: "active",
    function_tag: "CONCURRENT",
    pipeline_run_id: null,
    created_at: "2026-05-10T00:00:00Z",
    ...overrides,
  };
}

describe("EscalationForm", () => {
  beforeEach(() => {
    useAlertStore.setState({ alerts: [], selectedAlertId: null, escalationMap: new Map() });
    useUserStore.setState({
      user: { id: "u1", email: "x@x", name: "Test", organisation: null, role: "programme_manager", onboarding_complete: true, is_active: true, created_at: "", updated_at: "" },
      preferences: null,
    } as never);
  });

  it("disables submit when reason is empty", () => {
    render(<EscalationForm alert={makeAlert()} />);
    const submit = screen.getByRole("button", { name: /escalation\.submit/i });
    expect(submit).toBeDisabled();
  });

  it("enables submit once reason has 1+ chars", () => {
    render(<EscalationForm alert={makeAlert()} />);
    fireEvent.change(screen.getByPlaceholderText("escalation.reason_placeholder"), {
      target: { value: "Out of scope for me" },
    });
    expect(screen.getByRole("button", { name: /escalation\.submit/i })).not.toBeDisabled();
  });

  it("submit opens confirmation modal", () => {
    render(<EscalationForm alert={makeAlert()} />);
    fireEvent.change(screen.getByPlaceholderText("escalation.reason_placeholder"), {
      target: { value: "Out of scope for me" },
    });
    fireEvent.click(screen.getByRole("button", { name: /escalation\.submit/i }));
    expect(screen.getByText(/escalation\.confirm_title/i)).toBeInTheDocument();
  });

  it("demo-user-001 path mutates store without network", async () => {
    useUserStore.setState({
      user: { id: "demo-user-001", email: "x", name: "Demo", organisation: null, role: "programme_manager", onboarding_complete: true, is_active: true, created_at: "", updated_at: "" },
      preferences: null,
    } as never);
    const alert = makeAlert();
    useAlertStore.setState({ alerts: [alert], selectedAlertId: null, escalationMap: new Map() });

    render(<EscalationForm alert={alert} />);
    fireEvent.change(screen.getByPlaceholderText("escalation.reason_placeholder"), {
      target: { value: "Demo escalation" },
    });
    fireEvent.click(screen.getByRole("button", { name: /escalation\.submit/i }));
    fireEvent.click(screen.getByRole("button", { name: /escalation\.confirm_yes/i }));

    await new Promise((r) => setTimeout(r, 0));
    expect(useAlertStore.getState().alerts[0].status).toBe("escalated");
    expect(useAlertStore.getState().escalationMap.get(alert.id)?.reason).toBe("Demo escalation");
  });
});
