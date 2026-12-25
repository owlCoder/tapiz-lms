import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { NavEntry } from "../../../../types/NavItem";
import { useDesktopSidebarGroups } from "./useDesktopSidebarGroups";

const group = (key: string, size: number): NavEntry => ({
  kind: "group",
  group: {
    key,
    label: key,
    icon: null,
    items: Array.from({ length: size }, (_, index) => ({ label: key, to: `/${key}/${index}`, icon: null })),
  },
});
const long = [group("first", 6), group("second", 6)];

describe("sidebar groups", () => {
  beforeEach(() => localStorage.clear());

  it("opens a short menu in full and a long one only where the user is", () => {
    const short = renderHook(() => useDesktopSidebarGroups([group("first", 2), group("second", 2)], "/"));
    expect([...short.result.current.openGroups]).toEqual(["first", "second"]);

    const big = renderHook(() => useDesktopSidebarGroups(long, "/second/0"));
    expect([...big.result.current.openGroups]).toEqual(["second"]);
  });

  it("remembers what the user opened and closed", () => {
    const first = renderHook(() => useDesktopSidebarGroups(long, "/second/0"));
    act(() => first.result.current.toggleGroup("first"));
    act(() => first.result.current.toggleGroup("second"));
    expect([...first.result.current.openGroups]).toEqual(["first"]);
    first.unmount();

    const again = renderHook(() => useDesktopSidebarGroups(long, "/"));
    expect([...again.result.current.openGroups]).toEqual(["first"]);
  });

  it("reopens a closed group when the user navigates into it", () => {
    const view = renderHook(({ path }) => useDesktopSidebarGroups(long, path), { initialProps: { path: "/first/0" } });
    act(() => view.result.current.toggleGroup("first"));
    expect([...view.result.current.openGroups]).toEqual([]);

    view.rerender({ path: "/" });
    view.rerender({ path: "/first/1" });
    expect([...view.result.current.openGroups]).toEqual(["first"]);
  });
});
