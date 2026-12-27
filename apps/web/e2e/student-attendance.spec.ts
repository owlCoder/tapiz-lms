import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Release } from "../src/pages/public/changelog/types";

const { version: webVersion } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version: string };
const notificationCopy = JSON.parse(readFileSync(new URL("../src/i18n/locales/sr/notifications.json", import.meta.url), "utf8")).bell;

// Fully synthetic account and responses: this regression never signs into a real service.
const subject = {
  id: 1, name: "Razvoj softvera", code: "ERS", academicYear: "2026/2027", sortOrder: 0,
  absenceThreshold: 5, sessionTypeLimits: {}, weeklyHours: {}, studyProgramId: null,
  minAttendancePct: null, qrRotateIntervalSec: null, isActive: true, allowSelfEnrollment: false,
  smer: "PR", createdAt: "2026-10-01T10:00:00Z",
};
const sessions = [
  { id: 1, sessionNumber: 1, sessionType: "Predavanja", assistant: { id: 1, firstName: "Ana", lastName: "Test" } },
  { id: 2, sessionNumber: 1, sessionType: "Predavanja", assistant: { id: 2, firstName: "Boris", lastName: "Test" } },
  { id: 3, sessionNumber: 2, sessionType: "Predavanja", assistant: { id: 1, firstName: "Ana", lastName: "Test" } },
].map(row => ({ ...row, isActive: false, createdAt: "2026-10-20T10:00:00Z" }));

async function prepare(page: Page, attendanceError = false, showWhatsNew = false) {
  await page.addInitScript(({ version, showWhatsNew }) => {
    const claims = { sub: 1, role: "student", firstName: "Ana", lastName: "Student", plan: "pro", facultyId: 1, universityId: 1, exp: Math.floor(Date.now() / 1000) + 3600 };
    const token = `${btoa('{"alg":"HS256"}')}.${btoa(JSON.stringify(claims))}.synthetic`;
    sessionStorage.setItem("synthetic-token", token);
    localStorage.setItem("user", JSON.stringify(claims));
    localStorage.setItem("ev-lang", "sr");
    localStorage.setItem("ev-theme", "dark");
    if (showWhatsNew) localStorage.removeItem("tapiz_whats_new_seen_version");
    else localStorage.setItem("tapiz_whats_new_seen_version", version);
  }, { version: webVersion, showWhatsNew });
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (!url.pathname.startsWith("/api/")) {
      // Only the local dev app may receive requests. No real API is contacted.
      if (["localhost", "127.0.0.1"].includes(url.hostname)) return route.continue();
      return route.abort();
    }
    const path = url.pathname.slice(4);
    // The access token is not stored, so a page load trades the session cookie for one.
    if (path === "/auth/refresh") {
      const token = await page.evaluate(() => sessionStorage.getItem("synthetic-token"));
      return route.fulfill({ json: { token, role: "student", firstName: "Ana", lastName: "Student" } });
    }
    if (path === "/attendance/my" && attendanceError) return route.fulfill({ status: 503, json: { code: "INTERNAL_ERROR" } });
    const responses: Record<string, unknown> = {
      "/subjects/enrolled": [subject, { ...subject, id: 2, name: "Matematika", code: "MAT", sessionTypeLimits: { Predavanja: 0 } }],
      "/students/me": { id: 1, firstName: "Ana", lastName: "Student" },
      "/sessions/student": sessions,
      "/attendance/my": { attendances: [{ id: 1, recordedAt: "2026-10-20T10:00:00Z", session: sessions[0] }], totalSessions: 2 },
      "/license/current": { plan: "pro", licenseActive: true, licenseExpiresAt: null, licenseId: 1, status: "active", isTrial: false, graceUntil: null },
      "/personalization": { pinnedPages: null, homeLayout: null },
      "/plans/catalog": { plans: ["starter", "pro", "institution"], features: [], limits: {
        starter: { maxSubjects: 2, maxStorageBytes: null, features: ["qr_attendance"] },
        pro: { maxSubjects: 10, maxStorageBytes: null, features: ["*"] },
        institution: { maxSubjects: null, maxStorageBytes: null, features: ["*"] },
      } },
      "/health/ready": { status: "healthy", database: { status: "connected" } },
    };
    return route.fulfill({ json: responses[path] ?? [] });
  });
}

test("What's New downloads only displayed illustrations and preserves slide navigation", async ({ page }) => {
  await prepare(page, false, true);
  const releases = JSON.parse(readFileSync(new URL("../public/changelog.json", import.meta.url), "utf8")) as Release[];
  const featured = releases.find(release => (release.highlights?.length ?? 0) >= 2)!;
  const misc = JSON.parse(readFileSync(new URL("../src/i18n/locales/sr/misc.json", import.meta.url), "utf8"));
  const illustrations = new Set<string>();
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (/Illustration-[^/]+\.js$/.test(new URL(request.url()).pathname)) illustrations.add(request.url());
  });
  await page.route("**/changelog.json", route => route.fulfill({ json: [{
    ...featured, version: webVersion, date: new Date().toISOString().slice(0, 10), highlights: featured.highlights!.slice(0, 2),
  }] }));
  await page.goto("/dashboard?subjectId=1");
  const dialog = page.getByRole("dialog");
  const art = dialog.locator("svg.whatsnew-art");
  await expect(art).toBeVisible();
  expect(illustrations.size).toBe(1);
  await dialog.getByRole("button", { name: misc.whatsNew.next, exact: true }).click();
  await expect(art).toBeVisible();
  await expect.poll(() => illustrations.size).toBe(2);
  await dialog.getByRole("button", { name: misc.whatsNew.back, exact: true }).click();
  await expect(art).toBeVisible();
  expect(illustrations.size).toBe(2);
  await dialog.getByRole("button", { name: misc.whatsNew.next, exact: true }).click();
  await dialog.getByRole("button", { name: misc.whatsNew.dismissButton, exact: true }).click();
  await expect(dialog).not.toBeVisible();
  expect(errors).toEqual([]);
});

test("the unread badge stays current while the notification list loads only on opening", async ({ page }) => {
  await prepare(page);
  await page.clock.install();
  let listReads = 0;
  let badgeReads = 0;
  const message = "Termin konsultacija je izmenjen";
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/api/notifications**", route => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204 });
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/unread-count")) {
      badgeReads++;
      return route.fulfill({ json: { count: 1 } });
    }
    if (path.endsWith("/snooze")) return route.fulfill({ json: { snoozedUntil: null } });
    if (path === "/api/notifications") {
      listReads++;
      return route.fulfill({ json: { data: [{ id: 99, type: "INFO", message, isRead: false, createdAt: new Date().toISOString() }], totalPages: 1, page: 1, total: 1 } });
    }
    return route.abort();
  });
  await page.goto("/dashboard?subjectId=1");
  const bell = page.getByTitle(notificationCopy.title, { exact: true }).and(page.locator("button:visible")).first();
  await expect(bell).toBeVisible();
  await expect.poll(() => badgeReads).toBeGreaterThan(0);
  expect(listReads).toBe(0);
  await page.waitForLoadState("networkidle");
  await bell.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(message)).toBeVisible();
  expect(listReads).toBe(1);
  await bell.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(message)).not.toBeVisible();
  const previousBadgeReads = badgeReads;
  await page.clock.fastForward(125_000);
  await expect.poll(() => badgeReads).toBeGreaterThan(previousBadgeReads);
  expect(listReads).toBe(1);
  expect(errors).toEqual([]);
});

for (const width of [320, 390, 768, 1280]) {
  test(`student attendance is discoverable and fits a ${width}px screen`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await prepare(page);
    const pageErrors: string[] = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto("/dashboard?subjectId=1");
    const nav = page.getByRole("navigation", { name: "Aktivnosti predmeta" });
    await expect(nav.getByRole("link")).toHaveCount(10, { timeout: 20_000 });
    await expect(nav.getByRole("link").first()).toHaveAccessibleName("Prisustvo");
    await expect(page.getByRole("main").getByText("Prisustvo na 1 od 2 termina")).toBeVisible();
    expect(await nav.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    for (const link of await nav.getByRole("link").all()) {
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(width);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    if (width === 390) await page.getByRole("region", { name: "Aktivnosti predmeta", exact: true }).screenshot({ path: testInfo.outputPath("attendance-mobile.png") });
    await nav.getByRole("link", { name: "Objave" }).click();
    await expect(page.getByRole("region", { name: "Objave", exact: true })).toContainText("Ovde se pojavljuju obaveštenja sa ovog predmeta.");
    await page.getByRole("main").getByRole("link", { name: subject.name }).click();
    await nav.getByRole("link", { name: "Prisustvo" }).click();
    await expect(page.getByRole("region", { name: "Prisustvo", exact: true })).toContainText("Evidentirani termini");
    expect(pageErrors).toEqual([]);
  });
}

test("attendance deep links open their page and subject rules follow the selection", async ({ page }) => {
  await prepare(page);
  await page.goto("/dashboard?subjectId=1&tab=attendance");
  await expect(page.getByRole("heading", { name: "Prisustvo", level: 1 })).toBeVisible({ timeout: 20_000 });
  await page.getByRole("main").getByRole("link", { name: subject.name }).click();
  await expect(page.getByRole("main").getByText("Prisustvo u redu")).toBeVisible();
  await page.getByRole("button", { name: /Aktivni predmet/ }).click();
  await page.getByRole("list", { name: "Odabir predmeta" }).getByRole("button", { name: /Matematika/ }).click();
  await expect(page).toHaveURL(/subjectId=2/);
  await expect(page.getByRole("main").getByText("Prisustvo ispod uslova")).toBeVisible();
});

test("an attendance failure does not display a false zero or healthy status", async ({ page }) => {
  await prepare(page, true);
  await page.goto("/dashboard?subjectId=1");
  await expect(page.getByRole("alert")).toContainText("Prisustvo nije moguće učitati.", { timeout: 15_000 });
  await expect(page.getByRole("main").getByText("Prisustvo u redu")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pokušaj ponovo", exact: true })).toBeVisible();
});
