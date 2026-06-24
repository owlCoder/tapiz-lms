import type { Config } from "tailwindcss";
import plugin from "tailwindcss/plugin";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  "var(--color-primary-50)",
          100: "var(--color-primary-100)",
          200: "var(--color-primary-200)",
          300: "var(--color-primary-300)",
          400: "var(--color-primary-400)",
          500: "var(--color-primary-500)",
          600: "var(--color-primary-600)",
          700: "var(--color-primary-700)",
          800: "var(--color-primary-800)",
          900: "var(--color-primary-900)",
          950: "var(--color-primary-950)",
        },
      },
      keyframes: {
        "fade-in-up": {
          "0%":   { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "count-up": {
          "0%":   { opacity: "0", transform: "scale(0.85)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        "progress-fill": {
          "0%":   { width: "0%" },
        },
        "slide-in-right": {
          "0%":   { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-in-up":      "fade-in-up 0.4s ease both",
        "fade-in":         "fade-in 0.3s ease both",
        "count-up":        "count-up 0.5s ease both",
        "progress-fill":   "progress-fill 1s ease both",
        "slide-in-right":  "slide-in-right 0.35s ease both",
      },
    },
  },
  plugins: [
    plugin(({ addBase, addComponents }) => {
      // Primary palette – Prussian Navy (cool marine blue)
      addBase({
        ":root": {
          "--color-primary-50":  "#f0f7ff",
          "--color-primary-100": "#daeeff",
          "--color-primary-200": "#aed8ff",
          "--color-primary-300": "#70b8ff",
          "--color-primary-400": "#3292f8",
          "--color-primary-500": "#0e72e8",
          "--color-primary-600": "#0857cb",
          "--color-primary-700": "#0e4c8a",
          "--color-primary-800": "#0d3d6e",
          "--color-primary-900": "#0c3159",
          "--color-primary-950": "#071a35",
        },
      });

      addComponents({
        ".btn-primary": {
          display:        "inline-flex",
          alignItems:     "center",
          justifyContent: "center",
          padding:        "0.5rem 1rem",
          backgroundColor: "var(--color-primary-700)",
          color:          "#fff",
          fontSize:       "0.875rem",
          fontWeight:     "500",
          borderRadius:   "0.5rem",
          transition:     "background-color 0.15s",
          cursor:         "pointer",
          "&:hover":  { backgroundColor: "var(--color-primary-800)" },
          "&:active": { backgroundColor: "var(--color-primary-900)" },
          "&:disabled": { opacity: "0.4", cursor: "not-allowed" },
        },
        ".btn-secondary": {
          display:        "inline-flex",
          alignItems:     "center",
          justifyContent: "center",
          padding:        "0.5rem 1rem",
          backgroundColor: "#fff",
          color:          "#374151",
          fontSize:       "0.875rem",
          fontWeight:     "500",
          borderRadius:   "0.5rem",
          border:         "1px solid #e5e7eb",
          transition:     "background-color 0.15s",
          cursor:         "pointer",
          "&:hover":    { backgroundColor: "#f9fafb" },
          "&:active":   { backgroundColor: "#f3f4f6" },
          "&:disabled": { opacity: "0.4", cursor: "not-allowed" },
        },
        ".btn-danger": {
          display:        "inline-flex",
          alignItems:     "center",
          justifyContent: "center",
          padding:        "0.5rem 1rem",
          backgroundColor: "#dc2626",
          color:          "#fff",
          fontSize:       "0.875rem",
          fontWeight:     "500",
          borderRadius:   "0.5rem",
          transition:     "background-color 0.15s",
          "&:hover": { backgroundColor: "#b91c1c" },
        },
        ".input-field": {
          display:       "block",
          width:         "100%",
          padding:       "0.5rem 0.75rem",
          backgroundColor: "#fff",
          border:        "1px solid #e5e7eb",
          borderRadius:  "0.5rem",
          fontSize:      "0.875rem",
          color:         "#111827",
          transition:    "border-color 0.15s, box-shadow 0.15s",
          outline:       "none",
          "&::placeholder": { color: "#9ca3af" },
          "&:focus": {
            borderColor: "var(--color-primary-500)",
            boxShadow:   "0 0 0 3px color-mix(in srgb, var(--color-primary-500) 20%, transparent)",
          },
        },
        ".card": {
          backgroundColor: "#fff",
          borderRadius:    "0.75rem",
          border:          "1px solid #f3f4f6",
          boxShadow:       "0 1px 3px 0 rgb(0 0 0 / 0.06)",
          padding:         "1.25rem",
        },
        ".stat-card": {
          backgroundColor: "#fff",
          borderRadius:    "0.75rem",
          border:          "1px solid #f3f4f6",
          boxShadow:       "0 1px 3px 0 rgb(0 0 0 / 0.06)",
          padding:         "1.25rem",
          display:         "flex",
          flexDirection:   "column",
          gap:             "0.25rem",
        },
        ".label": {
          display:     "block",
          fontSize:    "0.875rem",
          fontWeight:  "500",
          color:       "#374151",
          marginBottom: "0.375rem",
        },
      });
    }),
  ],
};

export default config;