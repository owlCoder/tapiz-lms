import { expect, test, type Page } from "@playwright/test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

async function expectAccessible(page: Page) {
  await page.addScriptTag({ content: axeSource });
  const violations = await page.evaluate(async () => {
    const result = await (window as Window & { axe: { run: () => Promise<{ violations: unknown[] }> } }).axe.run();
    return result.violations;
  });
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
}

test.describe("public and protected route smoke", () => {
  test("login is keyboard-visible, accessible and visually stable", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/login");
    await expect(page.locator("input[type=email]")).toBeVisible();
    await expect(page.locator("input[type=password]")).toBeVisible();
    const fontState = await page.evaluate(async () => {
      const faces = await document.fonts.load('16px "Inter Variable"');
      await document.fonts.ready;

      const authPage = document.querySelector(".auth-page");

      return {
        loadedFaces: faces.length,
        computedFamily: authPage ? getComputedStyle(authPage).fontFamily : null,
      };
    });
    expect(fontState.loadedFaces).toBeGreaterThan(0);
    expect(fontState.computedFamily).toContain("Inter Variable");
    await expectAccessible(page);
    await expect(page).toHaveScreenshot("login-dark.png", { fullPage: true, animations: "disabled" });
  });

  test("protected assistant pages redirect unauthenticated users to login", async ({ page }) => {
    await page.goto("/assistant/my-timetable");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator("input[type=email]")).toBeVisible();
  });
});

test.describe("authenticated assistant smoke", () => {
  test.describe.configure({ mode: "serial" });

  test.skip(
    !process.env.TAPIZ_E2E_EMAIL || !process.env.TAPIZ_E2E_PASSWORD,
    "Set TAPIZ_E2E_EMAIL and TAPIZ_E2E_PASSWORD to run the authenticated smoke.",
  );

  test("timetable filter opens and keeps one coherent panel", async ({ page }) => {
    await signIn(page);
    await page.goto("/assistant/my-timetable");

    await expect(page.getByRole("heading", { name: /moj raspored|my timetable/i })).toBeVisible();
    await page.getByRole("button", { name: /drugi semestar|other semester|filter/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("button", { name: "1", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expectAccessible(page);
  });

  test("principal assistant workspaces load without an error boundary", async ({ page }) => {
    await signIn(page);

    for (const route of ["/assistant/docs", "/assistant/decks", "/assistant/assessments", "/assistant/attendance"]) {
      await page.goto(route);
      await expect(page).not.toHaveURL(/\/login$/);
      await expect(page.locator("body")).not.toContainText(/application error|something went wrong/i);
      await expect(page.getByRole("main").first()).toBeVisible();
    }
  });
});

async function signIn(page: Page) {
  await page.goto("/login");
  await page.locator("input[type=email]").fill(process.env.TAPIZ_E2E_EMAIL!);
  await page.locator("input[type=password]").fill(process.env.TAPIZ_E2E_PASSWORD!);
  await page.locator("button[type=submit]").click();
  await page.waitForURL(/\/overview(?:\/|$)/);
  const whatsNewDismiss = page.getByRole("button", { name: /razumem|got it/i });
  await whatsNewDismiss.waitFor({ state: "visible", timeout: 2_000 }).catch(() => undefined);
  if (await whatsNewDismiss.isVisible()) await whatsNewDismiss.click();
}
