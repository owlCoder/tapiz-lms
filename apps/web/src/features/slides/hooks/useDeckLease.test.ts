import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDeckLease } from "./useDeckLease";

// Plain functions rather than `vi.fn` spies: a spy tracks a rejected promise's settlement on its own,
// which vitest reports as an unhandled rejection even though the hook handled it.
type Call = () => Promise<void>;
const conflict: Call = async () => { throw { status: 409 }; };
const ok: Call = async () => {};
let acquireQueue: Call[] = [];
let refreshQueue: Call[] = [];
let acquireCalls = 0;
let refreshCalls = 0;
vi.mock("@tapizlabs/sdk/decks", () => ({
  deckService: {
    acquireLease: () => { acquireCalls++; return (acquireQueue.shift() ?? ok)(); },
    refreshLease: () => { refreshCalls++; return (refreshQueue.shift() ?? ok)(); },
  },
}));
vi.mock("../../../lib/keepaliveTransport", () => ({ sendKeepaliveRequest: () => {} }));

describe("useDeckLease", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    acquireQueue = [];
    refreshQueue = [];
    acquireCalls = 0;
    refreshCalls = 0;
  });
  afterEach(() => vi.useRealTimers());

  it("re-acquires after an initial 409 once the other editor leaves", async () => {
    acquireQueue = [conflict];
    const { result } = renderHook(() => useDeckLease(5, true));

    await act(async () => { await Promise.resolve(); });
    expect(result.current.state).toBe("denied");

    await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
    expect(acquireCalls).toBe(2);
    expect(refreshCalls).toBe(0);
    expect(result.current.canEdit).toBe(true);
  });

  it("re-acquires after a held lease is lost instead of refreshing it forever", async () => {
    refreshQueue = [conflict];
    const { result } = renderHook(() => useDeckLease(5, true));

    await act(async () => { await Promise.resolve(); });
    expect(result.current.state).toBe("held");

    // First tick is the short retry cadence (scheduled while acquiring), the refresh 409s there.
    await act(async () => { await vi.advanceTimersByTimeAsync(5_000); });
    expect(refreshCalls).toBe(1);
    expect(result.current.state).toBe("lost");

    await act(async () => { await vi.advanceTimersByTimeAsync(45_000); });
    expect(acquireCalls).toBe(2);
    expect(result.current.state).toBe("held");
  });
});
