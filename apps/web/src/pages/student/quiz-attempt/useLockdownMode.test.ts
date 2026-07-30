import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const recordFocusEvents = vi.fn(() => Promise.resolve({ data: { ok: true } }));

vi.mock("../../../features/knowledge", () => ({
  quizService: { recordFocusEvents: (...args: unknown[]) => recordFocusEvents(...(args as [])) },
}));

const { useLockdownMode } = await import("./useLockdownMode");

/**
 * Lockdown mode (#41), client half.
 *
 * The two things worth testing here are the ones a reviewer cannot eyeball: that ordinary browser
 * noise is not recorded as a departure, and that the feature can never end an attempt. Everything
 * else is plumbing.
 */

const ATTEMPT_ID = 42;

/** jsdom has no Fullscreen API, so the parts the hook reads are stubbed. */
function setFullscreen(active: boolean) {
  Object.defineProperty(document, "fullscreenElement", {
    configurable: true,
    value: active ? document.documentElement : null,
  });
  document.dispatchEvent(new Event("fullscreenchange"));
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, value: hidden });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers();
  recordFocusEvents.mockClear();
  Object.defineProperty(document, "fullscreenElement", { configurable: true, value: null });
  Object.defineProperty(document, "hidden", { configurable: true, value: false });
  document.documentElement.requestFullscreen = vi.fn(() => Promise.resolve());
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useLockdownMode", () => {
  it("records nothing at all when the quiz is not in lockdown mode", () => {
    renderHook(() => useLockdownMode(false, ATTEMPT_ID));

    act(() => { setHidden(true); setHidden(false); });
    act(() => { vi.advanceTimersByTime(60_000); });

    expect(recordFocusEvents).not.toHaveBeenCalled();
  });

  it("records a departure and reports it back to the student", () => {
    const { result } = renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    act(() => { setHidden(true); });

    expect(result.current.lossCount).toBe(1);
    expect(result.current.showWarning).toBe(true);
  });

  it("discards a departure too short to mean anything", () => {
    // An autofill popup, a permission prompt and a keyboard window-switch all fire blur for a
    // fraction of a second. Recording those would bury the departures that matter.
    const { result } = renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    act(() => { window.dispatchEvent(new Event("blur")); });
    act(() => { vi.advanceTimersByTime(50); window.dispatchEvent(new Event("focus")); });
    act(() => { vi.advanceTimersByTime(20_000); });

    expect(result.current.lossCount).toBe(0);
    expect(recordFocusEvents).not.toHaveBeenCalled();
  });

  it("keeps a departure that lasted long enough to be real, with its duration", () => {
    renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    act(() => { setHidden(true); });
    act(() => { vi.advanceTimersByTime(5_000); setHidden(false); });
    act(() => { vi.advanceTimersByTime(20_000); });

    expect(recordFocusEvents).toHaveBeenCalledTimes(1);
    const [attemptId, events] = recordFocusEvents.mock.calls[0] as unknown as [number, { kind: string; awayMs: number }[]];
    expect(attemptId).toBe(ATTEMPT_ID);
    expect(events).toHaveLength(1);
    expect(events[0].kind).toBe("visibility-hidden");
    expect(events[0].awayMs).toBeGreaterThanOrEqual(5_000);
  });

  it("counts one absence when several signals fire for the same departure", () => {
    // Switching apps on a phone fires blur AND visibilitychange AND fullscreenchange. That is one
    // absence; counting three would make the number meaningless.
    const { result } = renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    act(() => {
      window.dispatchEvent(new Event("blur"));
      setHidden(true);
      setFullscreen(false);
    });

    expect(result.current.lossCount).toBe(1);
  });

  it("batches departures into one request rather than one call each", () => {
    // The exam hot path: a whole class at once against a pool of max 1 connection per instance.
    renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    for (let i = 0; i < 3; i++) {
      act(() => { setHidden(true); });
      act(() => { vi.advanceTimersByTime(1_000); setHidden(false); });
    }
    act(() => { vi.advanceTimersByTime(20_000); });

    expect(recordFocusEvents).toHaveBeenCalledTimes(1);
    const [, events] = recordFocusEvents.mock.calls[0] as unknown as [number, unknown[]];
    expect(events).toHaveLength(3);
  });

  it("flushes what is still buffered when the attempt unmounts", () => {
    // Submitting ends the attempt immediately; an unflushed departure must not be lost.
    const { unmount } = renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    act(() => { setHidden(true); });
    act(() => { vi.advanceTimersByTime(2_000); });
    unmount();

    expect(recordFocusEvents).toHaveBeenCalledTimes(1);
  });

  it("never reports anything before an attempt id exists", () => {
    renderHook(() => useLockdownMode(true, null));

    act(() => { setHidden(true); });
    act(() => { vi.advanceTimersByTime(2_000); setHidden(false); });
    act(() => { vi.advanceTimersByTime(20_000); });

    expect(recordFocusEvents).not.toHaveBeenCalled();
  });

  it("survives a rejected report without surfacing an error during the exam", async () => {
    // A failed report is not something a student can act on, and must not interrupt the attempt.
    recordFocusEvents.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    act(() => { setHidden(true); });
    act(() => { vi.advanceTimersByTime(2_000); setHidden(false); });
    expect(() => { act(() => { vi.advanceTimersByTime(20_000); }); }).not.toThrow();
  });

  it("degrades to recording only when the browser refuses fullscreen", async () => {
    // iOS Safari and kiosk policies refuse the request. Refusing to run the exam would be worse
    // than running it without fullscreen, so departures are still recorded.
    document.documentElement.requestFullscreen = vi.fn(() => Promise.reject(new Error("denied")));
    const { result } = renderHook(() => useLockdownMode(true, ATTEMPT_ID));

    await act(async () => { await result.current.enterFullscreen(); });

    expect(result.current.isFullscreen).toBe(false);
    act(() => { setHidden(true); });
    expect(result.current.lossCount).toBe(1);
  });
});
