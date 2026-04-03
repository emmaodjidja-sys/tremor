import { create } from "zustand";
import type { User, UserPreferences, Theme } from "@/lib/types";

interface UserState {
  user: User | null;
  preferences: UserPreferences | null;
  theme: Theme;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setPreferences: (prefs: UserPreferences | null) => void;
  setTheme: (theme: Theme) => void;
  clear: () => void;
}

function resolveTheme(theme: Theme): "dark" | "light" {
  if (theme === "auto") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return theme;
}

export const useUserStore = create<UserState>((set) => ({
  user: null,
  preferences: null,
  theme: "dark",
  isLoading: true,
  setUser: (user) => set({ user, isLoading: false }),
  setPreferences: (preferences) => {
    if (preferences) {
      const resolved = resolveTheme(preferences.theme);
      document.documentElement.classList.toggle("dark", resolved === "dark");
      set({ preferences, theme: preferences.theme });
    } else {
      set({ preferences });
    }
  },
  setTheme: (theme) => {
    const resolved = resolveTheme(theme);
    document.documentElement.classList.toggle("dark", resolved === "dark");
    set({ theme });
  },
  clear: () => set({ user: null, preferences: null, isLoading: false }),
}));
