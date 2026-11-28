import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { IDLE_LOCK_STORAGE_KEY, useIdleLock } from "./useIdleLock";

const { useAuth, useSessionLockSetting } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useSessionLockSetting: vi.fn(),
}));

vi.mock("./useAuth", () => ({ useAuth }));
vi.mock("./useSessionLockSetting", async (importOriginal) => ({
  ...await importOriginal<typeof import("./useSessionLockSetting")>(),
  useSessionLockSetting,
}));
vi.mock("@tapizlabs/sdk/auth", () => ({ authService: {} }));

const MINUTE = 60_000;

beforeEach(() => {
  vi.useFakeTimers();
  const expiry = (Date.now() + 60 * MINUTE) / 1000;
  const token = `e30.${btoa(JSON.stringify({ exp: expiry }))}.signature`;
  useAuth.mockReturnValue({ user: { role: "assistant", sub: 1, token } });
  useSessionLockSetting.mockReturnValue({ data: undefined });
});

afterEach(() => {
  localStorage.clear();
  vi.useRealTimers();
});

it("defaults to off even with a stale timeout from before the reset", () => {
  localStorage.setItem("idleLock:minutes:1", "5");
  localStorage.setItem(IDLE_LOCK_STORAGE_KEY, String(Date.now() - 10 * MINUTE));
  const { result } = renderHook(() => useIdleLock());

  act(() => vi.advanceTimersByTime(10 * MINUTE));

  expect(result.current.locked).toBe(false);
});

it("locks after a selected timeout and clears the lock when the setting is switched off", () => {
  useSessionLockSetting.mockReturnValue({ data: { idleLockMinutes: 5 } });
  const { result, rerender } = renderHook(() => useIdleLock());

  act(() => vi.advanceTimersByTime(6 * MINUTE));
  expect(result.current.locked).toBe(true);

  useSessionLockSetting.mockReturnValue({ data: { idleLockMinutes: 0 } });
  rerender();
  expect(result.current.locked).toBe(false);
});

it("still prompts for reauthentication when the session expires with the idle lock off", () => {
  useSessionLockSetting.mockReturnValue({ data: { idleLockMinutes: 0 } });
  const { result } = renderHook(() => useIdleLock());

  act(() => vi.advanceTimersByTime(61 * MINUTE));

  expect(result.current.locked).toBe(true);
});
