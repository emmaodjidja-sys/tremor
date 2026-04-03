import { create } from "zustand";
import type { Alert } from "@/lib/types";

const SEVERITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  elevated: 2,
  watch: 3,
};

interface AlertState {
  alerts: Alert[];
  selectedAlertId: string | null;
  setAlerts: (alerts: Alert[]) => void;
  addAlert: (alert: Alert) => void;
  selectAlert: (id: string | null) => void;
  sortedAlerts: () => Alert[];
}

export const useAlertStore = create<AlertState>((set, get) => ({
  alerts: [],
  selectedAlertId: null,
  setAlerts: (alerts) => set({ alerts }),
  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts.filter((a) => a.id !== alert.id)],
    })),
  selectAlert: (id) => set({ selectedAlertId: id }),
  sortedAlerts: () => {
    const { alerts } = get();
    return [...alerts]
      .filter((a) => a.status === "active")
      .sort(
        (a, b) =>
          (SEVERITY_ORDER[a.severity] ?? 99) -
          (SEVERITY_ORDER[b.severity] ?? 99)
      );
  },
}));
