import type { ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useNotifications } from "./useNotifications";

const api = vi.hoisted(() => ({ getAll: vi.fn(), getUnreadCount: vi.fn(), getSnooze: vi.fn() }));
vi.mock("@tapizlabs/sdk/notifications", () => ({ notificationService: api }));
vi.mock("../../auth/hooks/useAuth", () => ({ useAuth: () => ({ user: { role: "student" } }) }));
vi.mock("../../../shared/hooks/useToast", () => ({ useToast: () => ({ showToast: vi.fn() }) }));
vi.mock("../../../i18n/useNamespace", () => ({ useNamespace: () => ({ t: (key: string) => key }) }));

let client: QueryClient;
afterEach(() => { client?.clear(); vi.useRealTimers(); focusManager.setFocused(undefined); });

describe("notification demand loading", () => {
  it("polls the badge with the bell closed and loads the list only while open", async () => {
    vi.useFakeTimers(); focusManager.setFocused(true);
    api.getAll.mockResolvedValue({ data: { data: [], totalPages: 1 } });
    api.getUnreadCount.mockResolvedValue({ data: { count: 3 } });
    api.getSnooze.mockResolvedValue({ data: { snoozedUntil: null } });
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result, rerender } = renderHook(({ open }) => useNotifications(open), { wrapper, initialProps: { open: false } });
    await act(async () => { await vi.advanceTimersByTimeAsync(240_050); });
    expect(result.current.unreadCount).toBe(3);
    expect(api.getUnreadCount).toHaveBeenCalledTimes(3);
    expect(api.getAll).not.toHaveBeenCalled();
    rerender({ open: true });
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(api.getAll).toHaveBeenCalledTimes(1);
    rerender({ open: false });
    await act(async () => { await vi.advanceTimersByTimeAsync(240_000); });
    expect(api.getAll).toHaveBeenCalledTimes(1);
    rerender({ open: true });
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(api.getAll).toHaveBeenCalledTimes(2);
  });
});
