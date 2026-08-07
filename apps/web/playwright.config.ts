import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.TAPIZ_E2E_BASE_URL ?? "http://127.0.0.1:5173";
const usesExternalServer = Boolean(process.env.TAPIZ_E2E_BASE_URL);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  // Chromium rendering/rasterization is not pixel-identical across OSes, so the
  // test keeps platform-specific baselines. {platform} is Playwright's
  // process.platform token (e.g. "win32", "linux"); do not custom-detect it.
  snapshotPathTemplate: "{testDir}/__screenshots__/{testFilePath}/{arg}-{platform}{ext}",
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
    colorScheme: "dark",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: usesExternalServer
    ? undefined
    : {
        command: "npm run dev -- --host 127.0.0.1 --port 5173",
        url: `${baseURL}/login`,
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
