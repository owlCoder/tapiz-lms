import { describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useStorageErrorText } from "./useStorageErrorText";

vi.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

describe("useStorageErrorText", () => {
  const text = () => renderHook(() => useStorageErrorText()).result.current;

  it.each([
    "FILE_STORAGE_UNAVAILABLE",
    "STORAGE_LIMIT_REACHED",
    "STORAGE_DOWNLOAD_LIMIT_REACHED",
    "STORAGE_QUOTA_EXCEEDED",
    "INVALID_FILE_TYPE",
  ])("says what storage refused: %s", async (code) => {
    expect(await text()({ code }, "fallback")).toBe(`errors.${code}`);
  });

  it("reads the code of a refused download from its blob", async () => {
    const details = new Blob([JSON.stringify({ code: "STORAGE_DOWNLOAD_LIMIT_REACHED" })]);
    expect(await text()({ code: "ERR_BAD_RESPONSE", details }, "fallback")).toBe("errors.STORAGE_DOWNLOAD_LIMIT_REACHED");
  });

  it("keeps the screen's own text for every other failure", async () => {
    expect(await text()({ code: "ERR_NETWORK" }, "fallback")).toBe("fallback");
    expect(await text()({ details: new Blob(["<html>"]) }, "fallback")).toBe("fallback");
    expect(await text()(new Error("boom"), "fallback")).toBe("fallback");
  });
});
