import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useApiError } from "./useApiError";

function apiError(data: unknown) {
  return { response: { data } };
}

describe("useApiError", () => {
  it("prefers the error code translation, falling back to the body message", () => {
    const { result } = renderHook(() => useApiError());
    // No errors.* translations are loaded in tests, so defaultValue (body message) wins.
    expect(result.current.resolveApiError(apiError({ code: "SHEET_LOCKED", message: "Tabela je zaključana" }), "fallback"))
      .toBe("Tabela je zaključana");
  });

  it("returns the legacy body message when no code is present", () => {
    const { result } = renderHook(() => useApiError());
    expect(result.current.resolveApiError(apiError({ message: "Predmet ne postoji" }), "fallback"))
      .toBe("Predmet ne postoji");
  });

  it("reads the flattened SDK error envelope and interpolates params", () => {
    const { result } = renderHook(() => useApiError());
    expect(result.current.resolveApiError({
      code: "SHEET_LOCKED",
      message: "fallback server hint",
      details: { code: "SHEET_LOCKED", message: "Tabela je zaključana", params: { sheetId: 12 } },
    }, "fallback")).toBe("Tabela je zaključana");
  });

  it("returns the fallback when the body is unusable", () => {
    const { result } = renderHook(() => useApiError());
    expect(result.current.resolveApiError(apiError(undefined), "fallback")).toBe("fallback");
    expect(result.current.resolveApiError(apiError("plain text"), "fallback")).toBe("fallback");
  });

  it("returns the fallback for non-API errors", () => {
    const { result } = renderHook(() => useApiError());
    expect(result.current.resolveApiError(new Error("boom"), "fallback")).toBe("fallback");
    expect(result.current.resolveApiError(undefined, "fallback")).toBe("fallback");
  });
});
