import { create } from "zustand";
import type { Alert, AlertStatus, EscalationPriority, NotificationChannel } from "@/lib/types";

const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  elevated: 2,
  watch: 3,
};

interface AlertState {
  alerts: Alert[];
  selectedAlertId: string | null;
  responseMap: Map<string, { responseId: string; response_type: string; created_at: string }>;
  outcomeMap: Map<string, { violence_outcome: string | null; response_complete_at: string | null }>;
  escalationMap: Map<string, {
    escalationId: string;
    reason: string;
    priority: EscalationPriority;
    notified_channels: NotificationChannel[];
    created_at: string;
  }>;
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: Alert) => void;
  selectAlert: (id: string | null) => void;
  updateAlertStatus: (id: string, status: AlertStatus) => void;
  setResponseData: (alertId: string, data: { responseId: string; response_type: string; created_at: string }) => void;
  setOutcomeData: (alertId: string, data: { violence_outcome: string | null; response_complete_at: string | null }) => void;
  setEscalationData: (alertId: string, data: {
    escalationId: string;
    reason: string;
    priority: EscalationPriority;
    notified_channels: NotificationChannel[];
    created_at: string;
  }) => void;
  sortedAlerts: () => Alert[];
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  selectedAlertId: null,
  responseMap: new Map(),
  outcomeMap: new Map(),
  escalationMap: new Map(),
  setAlerts: (alerts) => set({ alerts }),
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts.filter((a) => a.id !== alert.id)],
    })),
  selectAlert: (id) => set({ selectedAlertId: id }),
  updateAlertStatus: (id, status) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === id ? { ...a, status } : a,
      ),
    })),
  setResponseData: (alertId, data) =>
    set((state) => {
      const next = new Map(state.responseMap);
      next.set(alertId, data);
      return { responseMap: next };
    }),
  setOutcomeData: (alertId, data) =>
    set((state) => {
      const next = new Map(state.outcomeMap);
      next.set(alertId, data);
      return { outcomeMap: next };
    }),
  setEscalationData: (alertId, data) =>
    set((state) => {
      const next = new Map(state.escalationMap);
      next.set(alertId, data);
      return { escalationMap: next };
    }),
  sortedAlerts: () => {
    const { alerts } = get();
    const now = Date.now();
    const STATUS_RANK: Record<string, number> = {
      escalated: 0,
      active: 1,
      responded: 2,
    };
    return [...alerts]
      .filter(
        (a) => a.status === "escalated" || a.status === "active" || a.status === "responded",
      )
      .sort((a, b) => {
        const aRank = STATUS_RANK[a.status] ?? 99;
        const bRank = STATUS_RANK[b.status] ?? 99;
        if (aRank !== bRank) return aRank - bRank;

        const aExpired = a.expires_at && new Date(a.expires_at).getTime() < now;
        const bExpired = b.expires_at && new Date(b.expires_at).getTime() < now;
        if (aExpired !== bExpired) return aExpired ? 1 : -1;

        return (SEVERITY_ORDER[a.severity] ?? 99) - (SEVERITY_ORDER[b.severity] ?? 99);
      });
  },
}));
