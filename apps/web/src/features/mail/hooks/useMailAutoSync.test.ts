import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMailAutoSync } from "./useMailAutoSync";

describe("mail auto sync", () => {
  let visible = true;
  let online = true;
  const sync = vi.fn();
  let resolveSync: (() => void) | undefined;
  const finish = () => act(async () => { resolveSync?.(); });
  const show = (value: boolean) => act(() => {
    visible = value;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  beforeEach(() => {
    vi.useFakeTimers();
    visible = true;
    online = true;
    sync.mockReset();
    sync.mockImplementation(() => new Promise<void>((resolve) => { resolveSync = resolve; }));
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => visible ? "visible" : "hidden");
    vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("syncs on opening and once per minute while visible", async () => {
    renderHook(() => useMailAutoSync(1, 2, sync, false));
    expect(sync).toHaveBeenCalledTimes(1);
    expect(sync.mock.calls[0][0]).toEqual({ accountId: 1, folderId: 2 });
    await finish();
    advance(60_000);
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("does not sync while hidden and refreshes once on returning to stale mail", async () => {
    renderHook(() => useMailAutoSync(1, 2, sync, false));
    await finish();
    show(false);
    advance(5 * 60_000);
    expect(sync).toHaveBeenCalledTimes(1);
    show(true);
    expect(sync).toHaveBeenCalledTimes(2);
    await finish();
    show(false);
    show(true);
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("waits for a hidden initial workspace to become visible", () => {
    visible = false;
    renderHook(() => useMailAutoSync(1, 2, sync, false));
    advance(120_000);
    expect(sync).not.toHaveBeenCalled();
    show(true);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("waits for connectivity and refreshes once on reconnect", () => {
    online = false;
    renderHook(() => useMailAutoSync(1, 2, sync, false));
    advance(120_000);
    expect(sync).not.toHaveBeenCalled();
    act(() => { online = true; window.dispatchEvent(new Event("online")); });
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("never overlaps slow syncs or a manual refresh", async () => {
    const { result } = renderHook(() => useMailAutoSync(1, 2, sync, false));
    advance(180_000);
    act(() => result.current());
    expect(sync).toHaveBeenCalledTimes(1);
    await finish();
    act(() => result.current());
    expect(sync).toHaveBeenCalledTimes(2);
    await finish();
    advance(1_000);
    show(false);
    show(true);
    expect(sync).toHaveBeenCalledTimes(2);
  });

  it("syncs the new folder after an earlier sync settles", async () => {
    const { rerender } = renderHook(
      ({ folder, pending }) => useMailAutoSync(1, folder, sync, pending),
      { initialProps: { folder: 2, pending: false } },
    );
    rerender({ folder: 3, pending: true });
    expect(sync).toHaveBeenCalledTimes(1);
    await finish();
    rerender({ folder: 3, pending: false });
    expect(sync.mock.calls[1][0]).toEqual({ accountId: 1, folderId: 3 });
  });

  it("does not sync without a folder, and stops listening after unmount", () => {
    const { unmount } = renderHook(() => useMailAutoSync(1, null, sync, false));
    expect(sync).not.toHaveBeenCalled();
    unmount();
    advance(120_000);
    show(true);
    expect(sync).not.toHaveBeenCalled();
  });
});
