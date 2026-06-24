import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Test-only config. Run with `npm test` after installing the dev
// dependencies (vitest, jsdom, @testing-library/react, @testing-library/jest-dom).
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
