import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unloadAuthHeaders, keepTokenFreshForUnload, tryRefreshToken } from "../src/client/tokenRefresh";
import { configureTapizSdk, resetTapizSdkConfigForTests } from "../src/config/sdkConfig";

/** Minimal base64url JWT with the given `exp` (seconds). Signature is irrelevant — only decoded. */
function tokenExpiringIn(seconds: number, role = "student"): string {
  const encode = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + seconds;
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: 1, role, exp })}.sig`;
}

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

const baseUrls = {
  restApi: "https://api.tapiz.test/api",
  excelApi: "https://excel.tapiz.test",
  pdfApi: "https://pdf.tapiz.test",
};

describe("unloadAuthHeaders", () => {
  afterEach(() => resetTapizSdkConfigForTests());

  it("returns a Bearer header for a token with plenty of life left", () => {
    configureTapizSdk({ baseUrls, storage: memoryStorage({ token: tokenExpiringIn(3600) }) });

    expect(unloadAuthHeaders()).toEqual({ Authorization: expect.stringMatching(/^Bearer /) });
  });

  // The audit bug: an unload write used to attach an expired token and 401 silently, losing the
  // in-flight quiz answers / document edit it was meant to save.
  it("returns null for an already-expired token instead of a doomed header", () => {
    configureTapizSdk({ baseUrls, storage: memoryStorage({ token: tokenExpiringIn(-10) }) });

    expect(unloadAuthHeaders()).toBeNull();
  });

  it("returns null for a token expiring within the unload safety window", () => {
    configureTapizSdk({ baseUrls, storage: memoryStorage({ token: tokenExpiringIn(5) }) });

    expect(unloadAuthHeaders()).toBeNull();
  });

  it("returns null when no token is stored", () => {
    configureTapizSdk({ baseUrls, storage: memoryStorage() });

    expect(unloadAuthHeaders()).toBeNull();
  });

  it("returns null for a malformed token rather than throwing", () => {
    configureTapizSdk({ baseUrls, storage: memoryStorage({ token: "not-a-jwt" }) });

    expect(unloadAuthHeaders()).toBeNull();
  });
});

describe("keepTokenFreshForUnload", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    resetTapizSdkConfigForTests();
  });

  it("does not refresh a token that is still far from expiry", () => {
    const storage = memoryStorage({ token: tokenExpiringIn(8 * 3600) });
    const setItem = vi.spyOn(storage, "setItem");
    configureTapizSdk({ baseUrls, storage, auth: { refreshThresholdSeconds: 30 * 60 } });

    const stop = keepTokenFreshForUnload();
    vi.advanceTimersByTime(5 * 60 * 1000);
    stop();

    // No network stub needed: a refresh would have to write a new token to storage.
    expect(setItem).not.toHaveBeenCalled();
  });

  it("stops polling after teardown", () => {
    const storage = memoryStorage({ token: tokenExpiringIn(8 * 3600) });
    configureTapizSdk({ baseUrls, storage, auth: { refreshThresholdSeconds: 30 * 60 } });

    const stop = keepTokenFreshForUnload();
    stop();

    // Teardown must clear the interval; a surviving timer would keep firing here.
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("request token selection", () => {
  afterEach(() => resetTapizSdkConfigForTests());

  it("still sends a server-valid token when only the device clock considers it expired", async () => {
    const token = tokenExpiringIn(-60);
    configureTapizSdk({ baseUrls, storage: memoryStorage({ token }) });

    await expect(tryRefreshToken()).resolves.toBe(token);
  });
});
