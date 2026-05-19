import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "fs";
import { visualizer } from "rollup-plugin-visualizer";

const { version } = JSON.parse(readFileSync("./package.json", "utf-8"));

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(version),
  },
  plugins: [react(),
     visualizer({
      filename: "dist/stats.html",
      open: true,
      gzipSize: true,
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            // React core
            if (id.includes("react") && !id.includes("react-dom") && !id.includes("react-router")) {
              return "vendor-react-core";
            }
            // React DOM
            if (id.includes("react-dom")) {
              return "vendor-react-dom";
            }
            // React Router
            if (id.includes("react-router")) {
              return "vendor-router";
            }
            // Tiptap editor (likely large)
            if (id.includes("@tiptap")) {
              return "vendor-tiptap";
            }
            // Chart.js
            if (id.includes("chart.js") || id.includes("react-chartjs-2")) {
              return "vendor-charts";
            }
            // QR and utils
            if (id.includes("jsqr") || id.includes("qrcode-generator")) {
              return "vendor-qr";
            }
            // i18n
            if (id.includes("i18next") || id.includes("react-i18next")) {
              return "vendor-i18n";
            }
            // DnD kit
            if (id.includes("@dnd-kit")) {
              return "vendor-dnd";
            }
            return "vendor-other";
          }
        },
      },
    },
  },
});