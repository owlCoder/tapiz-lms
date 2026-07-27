import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { documentService } from "@tapizlabs/sdk/documents";
import { keepTokenFreshForUnload, unloadAuthHeaders } from "@tapizlabs/sdk/auth";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../models/DocumentConfig";

const AUTOSAVE_INTERVAL_MS = 30 * 1000;

/**
 * Best-effort save on page leave. A normal async XHR is not guaranteed to complete during
 * `beforeunload`, so we use a `keepalive` fetch (PATCH carries the lease session id) which the
 * browser is allowed to finish after the document unloads. The server still validates the lease.
 * Auth comes from `unloadAuthHeaders()` rather than storage directly, so an expired token is
 * skipped instead of producing a silent 401 (the editor also primes the token while open).
 */
function keepaliveSave(documentId: number, draft: DocumentDraft, sessionId: string): void {
  // Synchronous unload path: cannot await a refresh, so skip a token that would 401 anyway.
  const authHeaders = unloadAuthHeaders();
  if (!authHeaders) return;
  try {
    void fetch(`${env.restApiUrl}/documents/${documentId}`, {
      method: "PATCH",
      keepalive: true,
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({
        content: draft.content,
        headerConfig: draft.headerConfig,
        footerConfig: draft.footerConfig,
        pageConfig: draft.pageConfig,
        editingSessionId: sessionId,
      }),
    });
  } catch { /* best-effort */ }
}

export type SaveStatus = "saved" | "saving" | "dirty" | "conflict";

export interface DocumentDraft {
  content: TiptapDoc;
  headerConfig: HeaderConfig;
  footerConfig: FooterConfig;
  pageConfig: PageConfig;
}

interface UseDocumentAutosaveResult {
  status: SaveStatus;
  /** Marks the draft dirty so the next tick / blur will persist it. */
  markDirty: () => void;
  /** Forces an immediate save (used on blur). No-op when not dirty or not editable. */
  flush: () => Promise<void>;
}

/**
 * Saves the draft on a 30s interval and on blur, only when there are real changes since the last
 * successful save. A 409 from the lease guard flips status to "conflict" so the UI can go read-only.
 */
export function useDocumentAutosave(
  documentId: number | null,
  draftRef: React.MutableRefObject<DocumentDraft>,
  sessionId: string | null,
  editable: boolean,
): UseDocumentAutosaveResult {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const dirtyRef = useRef(false);
  const lastSavedRef = useRef<string>("");
  const savingRef = useRef(false);

  const markDirty = useCallback(() => {
    dirtyRef.current = true;
    setStatus((s) => (s === "conflict" ? s : "dirty"));
  }, []);

  const flush = useCallback(async () => {
    if (documentId == null || !editable || !sessionId) return;
    if (!dirtyRef.current || savingRef.current) return;

    const draft = draftRef.current;
    const snapshot = JSON.stringify(draft);
    if (snapshot === lastSavedRef.current) { dirtyRef.current = false; return; }

    savingRef.current = true;
    setStatus("saving");
    try {
      await documentService.update(documentId, {
        content: draft.content,
        headerConfig: draft.headerConfig,
        footerConfig: draft.footerConfig,
        pageConfig: draft.pageConfig,
        editingSessionId: sessionId,
      });
      lastSavedRef.current = snapshot;
      dirtyRef.current = false;
      setStatus("saved");
    } catch (e) {
      // The SDK rewraps failures as `TapizApiError` (flat `status`); the raw axios `response.status`
      // does not survive that, so both shapes are read or a lost lease would look like a plain
      // network hiccup and the editor would keep pretending it can save.
      const err = e as { status?: number; response?: { status?: number } };
      const httpStatus = err?.status ?? err?.response?.status;
      setStatus(httpStatus === 409 ? "conflict" : "dirty");
    } finally {
      savingRef.current = false;
    }
  }, [documentId, editable, sessionId, draftRef]);

  // Seed last-saved snapshot whenever a fresh document loads.
  useEffect(() => {
    lastSavedRef.current = JSON.stringify(draftRef.current);
    dirtyRef.current = false;
    setStatus("saved"); // eslint-disable-line react-hooks/set-state-in-effect
  }, [documentId, draftRef]);

  // Interval autosave.
  useEffect(() => {
    if (documentId == null || !editable) return;
    const timer = window.setInterval(() => { void flush(); }, AUTOSAVE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [documentId, editable, flush]);

  // An editor can be open and idle for longer than the token's remaining life; keep it refreshed so
  // the unload save below still authenticates.
  useEffect(() => {
    if (documentId == null || !editable) return;
    return keepTokenFreshForUnload();
  }, [documentId, editable]);

  /*
   * Save as soon as the tab stops being visible, rather than waiting for `beforeunload`.
   *
   * This is what keeps the browser's native "Reload site? Changes you made may not be saved" dialog
   * from appearing on refresh. That dialog is Chrome's own and cannot be restyled or replaced, so the
   * only way to remove it is to have nothing pending by the time the reload starts: `visibilitychange`
   * fires *before* the unload sequence, so a normal awaited flush still completes and clears `status`
   * back to "saved". `beforeunload` is too late for that - it can only fire the keepalive below.
   *
   * `pagehide` is the companion for the bfcache/iOS path, where `visibilitychange` is not guaranteed.
   */
  useEffect(() => {
    if (documentId == null || !editable) return;
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [documentId, editable, flush]);

  // Last-resort save on page leave via keepalive, for the case where the flush above could not run
  // or had not finished (a normal async flush would not reliably complete during unload).
  useEffect(() => {
    if (documentId == null || !editable) return;
    const handler = () => {
      if (!dirtyRef.current || !sessionId) return;
      const snapshot = JSON.stringify(draftRef.current);
      if (snapshot === lastSavedRef.current) return;
      keepaliveSave(documentId, draftRef.current, sessionId);
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [documentId, editable, sessionId, draftRef]);

  return { status, markDirty, flush };
}
