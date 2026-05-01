import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "fs";

const { version } = JSON.parse(readFileSync("./package.json", "utf-8"));

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            // React core + router
            if (id.includes("react") || id.includes("react-dom") || id.includes("react-router-dom")) {
              return "vendor-react";
            }
            // Chart.js (used only in dashboards)
            if (id.includes("chart.js") || id.includes("react-chartjs-2")) {
              return "vendor-charts";
            }
            // QR scanner (used only in scan page)
            if (id.includes("jsqr")) {
              return "vendor-jsqr";
            }
            // Other common UI libs
            if (id.includes("react-hook-form") || id.includes("react-query") || id.includes("axios")) {
              return "vendor-ui";
            }
            // All other node_modules go into a generic vendor chunk
            return "vendor";
          }
        },
      },
    },
  },
});