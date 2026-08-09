import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useScoreSheetWorkspaceFullscreen } from "./useScoreSheetWorkspaceFullscreen";

let fullscreenElement: Element | null;

function dispatchFullscreenChange(element: Element | null) {
  fullscreenElement = element;
  document.dispatchEvent(new Event("fullscreenchange"));
}

beforeEach(() => {
  fullscreenElement = null;
  document.body.style.overflow = "auto";
  document.documentElement.classList.remove("scoresheet-workspace-scroll-lock");
  Object.defineProperty(document, "fullscreenElement", {
    configurable: true,
    get: () => fullscreenElement,
  });
  Object.defineProperty(document.documentElement, "requestFullscreen", {
    configurable: true,
    value: vi.fn(() => Promise.resolve()),
  });
  Object.defineProperty(document, "exitFullscreen", {
    configurable: true,
    value: vi.fn(() => Promise.resolve()),
  });
});

afterEach(() => {
  document.body.style.overflow = "";
  document.documentElement.classList.remove("scoresheet-workspace-scroll-lock");
});

describe("useScoreSheetWorkspaceFullscreen", () => {
  it("requests fullscreen on documentElement and trusts fullscreenchange for active state", async () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();
    const { result } = renderHook(() => useScoreSheetWorkspaceFullscreen());

    await act(async () => { await result.current.toggle(); });

    expect(document.documentElement.requestFullscreen).toHaveBeenCalledOnce();
    expect(result.current.isActive).toBe(false);

    act(() => dispatchFullscreenChange(document.documentElement));

    expect(result.current.isActive).toBe(true);
    expect(document.documentElement).toHaveClass("scoresheet-workspace-scroll-lock");
    expect(document.fullscreenElement?.contains(document.body)).toBe(true);

    // A portaled DS menu/modal owns its own inline scroll lock. Exiting
    // fullscreen must not overwrite that lock or the value it will restore.
    document.body.style.overflow = "hidden";
    act(() => dispatchFullscreenChange(null));
    expect(result.current.isActive).toBe(false);
    expect(document.documentElement).not.toHaveClass("scoresheet-workspace-scroll-lock");
    expect(document.body.style.overflow).toBe("hidden");
    document.body.style.overflow = "auto";
    trigger.remove();
  });

  it("does not show a false active state when the browser rejects fullscreen", async () => {
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: vi.fn(() => Promise.reject(new Error("denied"))),
    });
    const { result } = renderHook(() => useScoreSheetWorkspaceFullscreen());

    await act(async () => { await result.current.toggle(); });

    expect(result.current.isActive).toBe(false);
    expect(document.body.style.overflow).toBe("auto");
  });

  it("leaves browser fullscreen and restores app chrome when the workspace unmounts", () => {
    const { unmount } = renderHook(() => useScoreSheetWorkspaceFullscreen());

    act(() => dispatchFullscreenChange(document.documentElement));
    expect(document.documentElement).toHaveClass("scoresheet-workspace-scroll-lock");

    unmount();

    expect(document.exitFullscreen).toHaveBeenCalledOnce();
    expect(document.documentElement).not.toHaveClass("scoresheet-workspace-scroll-lock");
  });

  it("uses focus mode when Fullscreen API is unavailable and exits it with Escape", async () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();
    Object.defineProperty(document.documentElement, "requestFullscreen", {
      configurable: true,
      value: undefined,
    });
    const { result } = renderHook(() => useScoreSheetWorkspaceFullscreen());

    await act(async () => { await result.current.toggle(); });

    expect(result.current.isNativeSupported).toBe(false);
    expect(result.current.isActive).toBe(true);
    expect(document.documentElement).toHaveClass("scoresheet-workspace-scroll-lock");

    await act(async () => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      await new Promise((resolve) => window.setTimeout(resolve, 130));
    });

    expect(result.current.isActive).toBe(false);
    expect(document.body.style.overflow).toBe("auto");
    expect(document.documentElement).not.toHaveClass("scoresheet-workspace-scroll-lock");

    await act(async () => { await new Promise((resolve) => requestAnimationFrame(resolve)); });
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
