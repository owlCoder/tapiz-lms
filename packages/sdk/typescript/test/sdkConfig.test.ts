import { afterEach, describe, expect, it, vi } from "vitest";
import { configureTapizSdk, getTapizSdkConfig, resetTapizSdkConfigForTests } from "../src/config/sdkConfig";

const baseUrls = {
  restApi: "https://api.tapiz.test/api",
  excelApi: "https://excel.tapiz.test",
  pdfApi: "https://pdf.tapiz.test",
};

describe("SDK config", () => {
  afterEach(() => resetTapizSdkConfigForTests());

  it("resolves base URLs and default runtime config", () => {
    configureTapizSdk({ baseUrls });

    const config = getTapizSdkConfig();

    expect(config.baseUrls.restApi).toBe(baseUrls.restApi);
    expect(config.auth.refreshThresholdSeconds).toBe(30 * 60);
    expect(config.scoreSheets.maxVersions).toBe(30);
  });

  it("uses configured adapters", () => {
    const storage = {
      getItem: vi.fn(() => "token"),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    const events = { dispatch: vi.fn() };
    const downloads = { downloadBlob: vi.fn() };

    configureTapizSdk({ baseUrls, storage, events, downloads });

    const config = getTapizSdkConfig();
    expect(config.storage.getItem("token")).toBe("token");
    config.events.dispatch("auth-updated");
    config.downloads.downloadBlob(new Blob(["ok"]), "file.txt");

    expect(events.dispatch).toHaveBeenCalledWith("auth-updated");
    expect(downloads.downloadBlob).toHaveBeenCalledOnce();
  });
});
