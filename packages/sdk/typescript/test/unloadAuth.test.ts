import axios from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { unloadAuthHeaders, keepTokenFreshForUnload, tryRefreshToken } from "../src/client/tokenRefresh";
import { setAccessToken } from "../src/client/accessToken";
import { configureTapizSdk, resetTapizSdkConfigForTests } from "../src/config/sdkConfig";

/** Minimal base64url JWT with the given `exp` (seconds). Signature is irrelevant — only decoded. */
function tokenExpiringIn(seconds: number): string {
  const encode = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + seconds;
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: 1, role: "student", exp })}.sig`;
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
  afterEach(() => {
    setAccessToken(null);
    resetTapizSdkConfigForTests();
  });

  it("returns a Bearer header for a token with plenty of life left", () => {
    setAccessToken(tokenExpiringIn(3600));

    expect(unloadAuthHeaders()).toEqual({ Authorization: expect.stringMatching(/^Bearer /) });
  });

  // The audit bug: an unload write used to attach an expired token and 401 silently, losing the
  // in-flight quiz answers / document edit it was meant to save.
  it("returns null for an already-expired token instead of a doomed header", () => {
    setAccessToken(tokenExpiringIn(-10));

    expect(unloadAuthHeaders()).toBeNull();
  });

  it("returns null for a token expiring within the unload safety window", () => {
    setAccessToken(tokenExpiringIn(5));

    expect(unloadAuthHeaders()).toBeNull();
  });

  it("returns null when there is no token", () => {
    expect(unloadAuthHeaders()).toBeNull();
  });

  it("returns null for a malformed token rather than throwing", () => {
    setAccessToken("not-a-jwt");

    expect(unloadAuthHeaders()).toBeNull();
  });
});

describe("keepTokenFreshForUnload", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    setAccessToken(null);
    resetTapizSdkConfigForTests();
  });

  it("does not refresh a token that is still far from expiry", () => {
    const storage = memoryStorage();
    const setItem = vi.spyOn(storage, "setItem");
    setAccessToken(tokenExpiringIn(8 * 3600));
    configureTapizSdk({ baseUrls, storage });

    const stop = keepTokenFreshForUnload();
    vi.advanceTimersByTime(5 * 60 * 1000);
    stop();

    expect(setItem).not.toHaveBeenCalled();
  });

  it("stops polling after teardown", () => {
    setAccessToken(tokenExpiringIn(8 * 3600));
    configureTapizSdk({ baseUrls, storage: memoryStorage() });

    const stop = keepTokenFreshForUnload();
    stop();

    // Teardown must clear the interval; a surviving timer would keep firing here.
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("session refresh", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setAccessToken(null);
    resetTapizSdkConfigForTests();
  });

  it("asks nothing of the server when nobody has signed in", async () => {
    const post = vi.spyOn(axios, "post");
    configureTapizSdk({ baseUrls, storage: memoryStorage() });

    await expect(tryRefreshToken()).resolves.toBeNull();
    expect(post).not.toHaveBeenCalled();
  });

  it("restores a session from the cookie after a reload, once for parallel callers", async () => {
    const token = tokenExpiringIn(3600);
    const post = vi.spyOn(axios, "post").mockResolvedValue({ data: { token } });
    const storage = memoryStorage({ user: "{}", token: "old", refreshToken: "legacy" });
    configureTapizSdk({ baseUrls, storage, events: { dispatch: () => {} } });

    await expect(Promise.all([tryRefreshToken(), tryRefreshToken()])).resolves.toEqual([token, token]);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(
      `${baseUrls.restApi}/auth/refresh`,
      { refreshToken: "legacy" },
      { headers: { "X-Tapiz-Session": "cookie" }, withCredentials: true },
    );
    expect(storage.getItem("token")).toBeNull();
    expect(storage.getItem("refreshToken")).toBeNull();
  });

  it("keeps the session when the server cannot be reached", async () => {
    vi.spyOn(axios, "post").mockRejectedValue(new Error("offline"));
    const storage = memoryStorage({ user: "{}" });
    configureTapizSdk({ baseUrls, storage });

    await expect(tryRefreshToken()).resolves.toBeNull();
    expect(storage.getItem("user")).toBe("{}");
  });

  it("ends the session when the server refuses it", async () => {
    vi.spyOn(axios, "post").mockRejectedValue({ isAxiosError: true, response: { status: 401, data: { code: "REFRESH_TOKEN_INVALID" } } });
    const dispatch = vi.fn();
    const storage = memoryStorage({ user: "{}" });
    configureTapizSdk({ baseUrls, storage, events: { dispatch } });

    await expect(tryRefreshToken()).resolves.toBeNull();
    expect(storage.getItem("user")).toBeNull();
    expect(dispatch).toHaveBeenCalledWith("session-ended", { reason: "revoked" });
  });
});
