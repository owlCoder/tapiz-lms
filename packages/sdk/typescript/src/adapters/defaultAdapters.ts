import type { ResolvedTapizSdkConfig } from "../config/sdkConfig";

const safeWindow = () => (typeof window === "undefined" ? undefined : window);

export const createBrowserStorageAdapter = (): ResolvedTapizSdkConfig["storage"] => ({
  getItem: (key) => safeWindow()?.localStorage?.getItem(key) ?? null,
  setItem: (key, value) => safeWindow()?.localStorage?.setItem(key, value),
  removeItem: (key) => safeWindow()?.localStorage?.removeItem(key),
});

export const createBrowserEventAdapter = (): ResolvedTapizSdkConfig["events"] => ({
  dispatch: (eventName, detail) => {
    const w = safeWindow();
    if (!w) return;
    // CustomEvent only when there is something to carry: a plain Event keeps the existing
    // payload-free events byte-identical for any listener already reading them.
    w.dispatchEvent(
      detail === undefined ? new Event(eventName) : new CustomEvent(eventName, { detail }),
    );
  },
});

export const createBrowserDownloadAdapter = (): ResolvedTapizSdkConfig["downloads"] => ({
  downloadBlob: (blob, filename) => {
    const w = safeWindow();
    const d = typeof document === "undefined" ? undefined : document;
    if (!w || !d) {
      throw new Error("[tapiz-sdk] No download adapter is available in this runtime.");
    }

    const objectUrl = w.URL.createObjectURL(blob);
    const anchor = d.createElement("a");
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.click();
    w.URL.revokeObjectURL(objectUrl);
  },
});
