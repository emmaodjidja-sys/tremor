import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        tactical: {
          900: "#0a0a0a",
          800: "#121212",
          700: "#1e1e1e",
        },
        alert: {
          critical: "#ff2a2a",
          "critical-bg": "rgba(255, 42, 42, 0.1)",
          high: "#f59e0b",
          "high-bg": "rgba(245, 158, 11, 0.1)",
          elevated: "#facc15",
          "elevated-bg": "rgba(250, 204, 21, 0.1)",
          safe: "#10b981",
          responded: "#06b6d4",
          watch: "#6b7280",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
