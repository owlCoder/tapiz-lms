import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// Test-only config. Run with `npm test` after installing the dev
// dependencies (vitest, jsdom, @testing-library/react, @testing-library/jest-dom).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
    // Mirrors vite.config.ts's dedupe — without it, a symlinked @tapizlabs/ui (npm link, local
    // dev) resolves its own "react" import relative to its real path instead of apps/web's,
    // pulling in a second React instance and breaking hooks inside design-system components.
    dedupe: ["react", "react-dom"],
  },
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    // `lib/env` validates these at import; CI has no apps/web/.env. Placeholders only, never called.
    env: {
      VITE_TAPIZ_REST_API_URL: "http://localhost:3001/api",
      VITE_TAPIZ_EXCEL_API_URL: "http://localhost:3003",
      VITE_TAPIZ_PDF_API_URL: "http://localhost:3002",
    },
  },
});
