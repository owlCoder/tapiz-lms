import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { documentService } from "@tapizlabs/sdk/documents";
import { keepTokenFreshForUnload } from "@tapizlabs/sdk/auth";
import { sendKeepaliveRequest } from "../../../lib/keepaliveTransport";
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
function keepaliveSave(documentId: number, draft: DocumentDraft, sessionId: string, baseContentVersion: number | undefined): void {
  // Synchronous unload path: cannot await a refresh, so skip a token that would 401 anyway.
  sendKeepaliveRequest(`${env.restApiUrl}/documents/${documentId}`, "PATCH", {
    content: draft.content,
    headerConfig: draft.headerConfig,
    footerConfig: draft.footerConfig,
    pageConfig: draft.pageConfig,
    editingSessionId: sessionId,
    baseContentVersion,
  });
}

/** `outdated`: someone saved a newer version since this editor loaded; only a reload helps. */
export type SaveStatus = "saved" | "saving" | "dirty" | "conflict" | "outdated";

/** `stale`: stored, but newer edits arrived while the request was in flight. */
type SaveOutcome = "saved" | "stale" | "failed";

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
  /**
   * Saves pending edits now, waiting for a save already in flight. Resolves true only once the latest
   * edit is confirmed stored (or there was nothing to store); false when it could not be saved.
   * Never rejects, so fire-and-forget callers need no catch.
   */
  flush: () => Promise<boolean>;
}

/**
 * Saves the draft on a 30s interval and on blur, only when there are real changes since the last
 * successful save. A 409 from the lease guard flips status to "conflict" so the UI can go read-only;
 * a 409 from the version guard flips it to "outdated".
 *
 * `contentVersion` is the version of the loaded document. Every save sends the version it builds on
 * and adopts the one the server returns, so a stale editor can never overwrite a newer save.
 */
export function useDocumentAutosave(
  documentId: number | null,
  draftRef: React.MutableRefObject<DocumentDraft>,
  sessionId: string | null,
  editable: boolean,
  contentVersion?: number,
): UseDocumentAutosaveResult {
  const [status, setStatus] = useState<SaveStatus>("saved");
  const dirtyRef = useRef(false);
  const lastSavedRef = useRef<string>("");
  const versionRef = useRef<number | undefined>(contentVersion);
  useEffect(() => {
    versionRef.current = contentVersion;
  }, [documentId, contentVersion]);

  /*
   * `revisionRef` counts edits; a save only clears "dirty" when no edit arrived while it was in
   * flight. Clearing it unconditionally used to mark text typed during a slow save as saved, so
   * neither the next tick nor the unload save ever sent it. `generationRef` changes whenever another
   * document loads, so a late response for the previous one cannot touch this one's state.
   */
  const revisionRef = useRef(0);
  const generationRef = useRef(0);
  const inflightRef = useRef<Promise<SaveOutcome> | null>(null);
  // A queued callback belongs to the entity and lease that created it. Never let it read a
  // replacement draft after awaiting a request from the previous editor.
  const operation = useMemo(() => ({ documentId, draftRef, sessionId, editable }), [documentId, draftRef, sessionId, editable]);
  const activeOperationRef = useRef<typeof operation | null>(null);
  useEffect(() => {
    activeOperationRef.current = operation;
    return () => { activeOperationRef.current = null; };
  }, [operation]);

  const markDirty = useCallback(() => {
    revisionRef.current++;
    dirtyRef.current = true;
    setStatus((s) => (s === "conflict" || s === "outdated" ? s : "dirty"));
  }, []);

  const saveOnce = useCallback(async (): Promise<SaveOutcome> => {
    if (activeOperationRef.current !== operation) return "failed";
    if (!dirtyRef.current) return "saved";
    if (documentId == null || !editable || !sessionId) return "failed";

    const generation = generationRef.current;
    const revision = revisionRef.current;
    const draft = draftRef.current;
    const snapshot = JSON.stringify(draft);
    if (snapshot === lastSavedRef.current) {
      dirtyRef.current = false;
      setStatus("saved");
      return "saved";
    }

    setStatus("saving");
    try {
      const saved = await documentService.update(documentId, {
        content: draft.content,
        headerConfig: draft.headerConfig,
        footerConfig: draft.footerConfig,
        pageConfig: draft.pageConfig,
        editingSessionId: sessionId,
        baseContentVersion: versionRef.current,
      });
      if (activeOperationRef.current !== operation || generation !== generationRef.current) return "failed";
      versionRef.current = saved.data.contentVersion;
      lastSavedRef.current = snapshot;
      if (revisionRef.current !== revision) {
        setStatus("dirty");
        return "stale";
      }
      dirtyRef.current = false;
      setStatus("saved");
      return "saved";
    } catch (e) {
      if (activeOperationRef.current !== operation || generation !== generationRef.current) return "failed";
      // The SDK rewraps failures as `TapizApiError` (flat `status`); the raw axios `response.status`
      // does not survive that, so both shapes are read or a lost lease would look like a plain
      // network hiccup and the editor would keep pretending it can save.
      const err = e as { status?: number; code?: string; response?: { status?: number } };
      const httpStatus = err?.status ?? err?.response?.status;
      if (err?.code === "DOCUMENT_CONTENT_CONFLICT") setStatus("outdated");
      else setStatus(httpStatus === 409 ? "conflict" : "dirty");
      return "failed";
    }
  }, [documentId, editable, sessionId, draftRef, operation]);

  const flush = useCallback(async (): Promise<boolean> => {
    // Wait for a save already on the wire instead of reporting success before it lands.
    const generation = generationRef.current;
    while (inflightRef.current) {
      await inflightRef.current;
      if (activeOperationRef.current !== operation || generation !== generationRef.current) return false;
    }
    if (activeOperationRef.current !== operation || generation !== generationRef.current) return false;
    // A second pass sends edits made during the first; if even that is overtaken the user is still
    // editing, and the next tick continues.
    for (let pass = 0; pass < 2; pass++) {
      const run = saveOnce();
      inflightRef.current = run;
      let outcome: SaveOutcome;
      try {
        outcome = await run;
      } finally {
        if (inflightRef.current === run) inflightRef.current = null;
      }
      if (outcome !== "stale") return outcome === "saved";
    }
    return false;
  }, [saveOnce, operation]);

  // Seed last-saved snapshot whenever a fresh document loads.
  useEffect(() => {
    generationRef.current++;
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
      keepaliveSave(documentId, draftRef.current, sessionId, versionRef.current);
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [documentId, editable, sessionId, draftRef]);

  return { status, markDirty, flush };
}
