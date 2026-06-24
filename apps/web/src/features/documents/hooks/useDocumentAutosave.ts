import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { documentService } from "@tapizlabs/sdk/documents";
import type { TiptapDoc } from "../models/DocumentContent";
import type { HeaderConfig, FooterConfig, PageConfig } from "../models/DocumentConfig";

const AUTOSAVE_INTERVAL_MS = 30 * 1000;

/**
 * Best-effort save on page leave. A normal async XHR is not guaranteed to complete during
 * `beforeunload`, so we use a `keepalive` fetch (PATCH carries the lease session id) which the
 * browser is allowed to finish after the document unloads. The server still validates the lease.
 */
function keepaliveSave(documentId: number, draft: DocumentDraft, sessionId: string): void {
  const token = localStorage.getItem("token");
  try {
    void fetch(`${env.restApiUrl}/documents/${documentId}`, {
      method: "PATCH",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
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
      const status = (e as { response?: { status?: number } }).response?.status;
      setStatus(status === 409 ? "conflict" : "dirty");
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

  // Best-effort save on page leave via keepalive (a normal async flush would not reliably complete).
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
