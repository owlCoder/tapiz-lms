import { StrictMode, type ReactNode } from "react";
import { renderHook, act, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useInlineImages } from "./useInlineImages";

function strictModeWrapper({ children }: { children: ReactNode }) {
  return <StrictMode>{children}</StrictMode>;
}

describe("useInlineImages", () => {
  it("publishes resolved URLs after a Strict Mode effect remount", async () => {
    const resolveUrl = vi.fn(async (fileId: string) => `https://storage.test/${fileId}`);

    const { result } = renderHook(
      () => useInlineImages({
        upload: async () => ({ fileId: "uploaded", url: "", width: null, height: null }),
        resolveUrl,
      }),
      { wrapper: strictModeWrapper },
    );

    act(() => result.current.ensureResolved(["imported-image"]));

    await waitFor(() => {
      expect(result.current.urlFor("imported-image")).toBe("https://storage.test/imported-image");
    });
    expect(resolveUrl).toHaveBeenCalledWith("imported-image");
  });

  it("exposes a loading state while imported URLs are pending", async () => {
    let release: ((url: string) => void) | undefined;
    const resolveUrl = vi.fn(() => new Promise<string>((resolve) => { release = resolve; }));

    const { result } = renderHook(() => useInlineImages({
      upload: async () => ({ fileId: "uploaded", url: "", width: null, height: null }),
      resolveUrl,
    }));

    act(() => result.current.ensureResolved(["slow-image"]));
    expect(result.current.isResolving).toBe(true);

    await act(async () => {
      release?.("https://storage.test/slow-image");
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(result.current.isResolving).toBe(false);
      expect(result.current.urlFor("slow-image")).toBe("https://storage.test/slow-image");
    });
  });
});
