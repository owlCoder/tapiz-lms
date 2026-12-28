import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { useTranslation } from "react-i18next";
import { describe, expect, it } from "vitest";
import i18n, { ensureNamespace, i18nReady, loadAndSwitch } from "./config";

describe("on-demand translations", () => {
  it("boots shared/offline copy and leaves unrelated namespaces unloaded", async () => {
    await i18nReady;
    expect(i18n.hasResourceBundle("sr", "common")).toBe(true);
    expect(i18n.hasResourceBundle("sr", "misc")).toBe(true);
    for (const ns of ["landing", "auth", "forms", "admin", "analytics"]) {
      expect(i18n.hasResourceBundle("sr", ns)).toBe(false);
    }
  });

  it("loads a nested useTranslation consumer before displaying it", async () => {
    function AuthCopy() {
      const { t } = useTranslation("auth");
      return <p>{t("login.title")}</p>;
    }
    render(<Suspense fallback={<p>Loading</p>}><AuthCopy /></Suspense>);
    const expected = (await import("./locales/sr/auth.json")).default.login.title;
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(screen.queryByText("login.title")).not.toBeInTheDocument();
    expect(i18n.hasResourceBundle("sr", "analytics")).toBe(false);
  });

  it("loads only requested namespaces when changing language and retains Serbian fallback", async () => {
    await ensureNamespace("forms");
    await loadAndSwitch("en");
    expect(i18n.language).toBe("en");
    expect(i18n.t("auth:login.title")).toBe("Sign in");
    expect(i18n.hasResourceBundle("en", "forms")).toBe(true);
    expect(i18n.hasResourceBundle("sr", "forms")).toBe(true);
    expect(i18n.hasResourceBundle("en", "analytics")).toBe(false);
    expect(i18n.hasResourceBundle("en", "landing")).toBe(false);
  });

  it("makes the latest rapid language selection win", async () => {
    await Promise.all([loadAndSwitch("fr"), loadAndSwitch("hu")]);
    expect(i18n.language).toBe("hu");
    expect(i18n.hasResourceBundle("hu", "auth")).toBe(true);
    expect(i18n.hasResourceBundle("hu", "analytics")).toBe(false);
    await loadAndSwitch("sr");
  });
});
