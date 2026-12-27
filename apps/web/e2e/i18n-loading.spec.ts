import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const languages = ["sr", "sr-Cyrl", "en", "fr", "hu"] as const;
function copy(lang: string, namespace: string) {
  return JSON.parse(readFileSync(new URL(`../src/i18n/locales/${lang}/${namespace}.json`, import.meta.url), "utf8"));
}

test.beforeEach(async ({ page }) => {
  await page.route("**/*", route => {
    const url = new URL(route.request().url());
    return ["localhost", "127.0.0.1"].includes(url.hostname) ? route.continue() : route.abort();
  });
});

for (const lang of languages) {
  test(`cold login loads translated copy for ${lang}`, async ({ page }) => {
    await page.addInitScript(language => localStorage.setItem("ev-lang", language), lang);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto("/login");
    await expect(page.locator("input[type=email]")).toBeVisible();
    await expect(page.getByRole("heading", { name: copy(lang, "auth").login.title, exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("switches all languages on demand and keeps translated routes after navigation and reload", async ({ page }) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem("ev-lang")) localStorage.setItem("ev-lang", "sr");
  });
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/privacy-policy");
  let current = "sr";
  const names = { sr: "Srpski", "sr-Cyrl": "Српски", en: "English", fr: "Français", hu: "Magyar" } as const;
  for (const target of ["en", "fr", "hu", "sr-Cyrl", "sr"] as const) {
    // Language sits in the header's preferences popup: open it, open the language page, pick.
    await page.getByRole("button", { name: copy(current, "landing").navbar.preferences, exact: true }).click();
    const popup = page.locator(".site-preferences");
    await popup.getByRole("button", { name: new RegExp(`^${copy(current, "common").language.label}`) }).click();
    await popup.getByRole("button", { name: names[target] }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", target === "sr" ? "sr-Latn" : target);
    await expect(page.getByRole("heading", { name: copy(target, "landing").footer.privacyTitle, exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    current = target;
  }
  await page.getByRole("link", { name: copy(current, "landing").footer.links.changelog, exact: true }).first().click();
  await expect(page).toHaveURL(/\/changelog$/);
  await expect(page.getByRole("heading", { name: copy(current, "misc").changelog.title, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: copy(current, "misc").changelog.title, exact: true })).toBeVisible();
  expect(await page.locator("body").innerText()).not.toMatch(/\b(?:navbar|whatsNew|footer|changelog)\.[a-zA-Z]/);
  expect(errors).toEqual([]);
});

test("shows translated offline copy without fetching another namespace", async ({ page, context }) => {
  await page.addInitScript(() => localStorage.setItem("ev-lang", "sr"));
  await page.goto("/login");
  await expect(page.locator("input[type=email]")).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByRole("heading", { name: copy("sr", "misc").offline.title, exact: true })).toBeVisible();
  await context.setOffline(false);
  await expect(page.locator("input[type=email]")).toBeVisible();
});
