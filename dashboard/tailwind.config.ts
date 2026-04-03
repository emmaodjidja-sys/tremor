import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        tremor: {
          bg: "#212738",
          "bg-alt": "#1e2435",
          "bg-card": "#1a1f2e",
          border: "#2a3148",
          warm: "#c4704b",
          cool: "#2a7d6e",
          blue: "#5b8a9a",
          gold: "#d4a04a",
        },
        traffic: {
          green: "#22c55e",
          amber: "#f59e0b",
          red: "#ef4444",
        },
        severity: {
          critical: "#dc2626",
          high: "#c4704b",
          elevated: "#d4a04a",
          watch: "#6b7280",
        },
        "tremor-light": {
          bg: "#f8f9fa",
          "bg-alt": "#ffffff",
          "bg-card": "#ffffff",
          border: "#e2e5ea",
        },
      },
      fontFamily: {
        sans: ["IBM Plex Sans", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
        serif: ["Instrument Serif", "Georgia", "serif"],
      },
      borderRadius: {
        panel: "2px",
      },
    },
  },
  plugins: [],
} satisfies Config;
