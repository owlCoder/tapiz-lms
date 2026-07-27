import { useCallback, useEffect, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { deckService } from "@tapizlabs/sdk/decks";
import { keepTokenFreshForUnload, unloadAuthHeaders } from "@tapizlabs/sdk/auth";
import type { DeckContent, DeckConfig } from "../models";

const AUTOSAVE_INTERVAL_MS = 30 * 1000;

/**
 * Best-effort save on page leave, same approach as documents: a normal async XHR is not guaranteed
 * to complete during `beforeunload`, so this uses a `keepalive` fetch. The server still validates
 * the lease.
 */
function keepaliveSave(deckId: number, draft: DeckDraft, sessionId: string): void {
  const authHeaders = unloadAuthHeaders();
  if (!authHeaders) return;
  try {
    void fetch(`${env.restApiUrl}/decks/${deckId}`, {
      method: "PATCH",
      keepalive: true,
      headers: { "Content-Type": "application/json", ...authHeaders },
      body: JSON.stringify({
        slides: draft.slides,
        deckConfig: draft.deckConfig,
        editingSessionId: sessionId,
      }),
    });
  } catch { /* best-effort */ }
}

export type DeckSaveStatus = "saved" | "saving" | "dirty" | "conflict";

export interface DeckDraft {
  slides: DeckContent;
  deckConfig: DeckConfig;
}

interface UseDeckAutosaveResult {
  status: DeckSaveStatus;
  /** Marks the draft dirty so the next tick will persist it. Cheap — safe to call per pointer move. */
  markDirty: () => void;
  /** Forces an immediate save. No-op when not dirty or not editable. */
  flush: () => Promise<void>;
}

/**
 * Saves the deck on a 30s interval and on demand, only when there are real changes.
 *
 * Difference from `useDocumentAutosave`: a canvas drag fires a change on every pointer move, so
 * `markDirty` must stay allocation-free — it only flips a ref and (at most once per dirty streak)
 * a status flag. The expensive `JSON.stringify` comparison happens in `flush`, on the interval,
 * not per frame.
 */
export function useDeckAutosave(
  deckId: number | null,
  draftRef: React.MutableRefObject<DeckDraft>,
  sessionId: string | null,
  editable: boolean,
): UseDeckAutosaveResult {
  const [status, setStatus] = useState<DeckSaveStatus>("saved");
  const dirtyRef = useRef(false);
  const lastSavedRef = useRef<string>("");
  const savingRef = useRef(false);

  const markDirty = useCallback(() => {
    if (dirtyRef.current) return; // already dirty — avoid a setState per pointer move
    dirtyRef.current = true;
    setStatus((s) => (s === "conflict" ? s : "dirty"));
  }, []);

  const flush = useCallback(async () => {
    if (deckId == null || !editable || !sessionId) return;
    if (!dirtyRef.current || savingRef.current) return;

    const draft = draftRef.current;
    const snapshot = JSON.stringify(draft);
    if (snapshot === lastSavedRef.current) { dirtyRef.current = false; return; }

    savingRef.current = true;
    setStatus("saving");
    try {
      await deckService.update(deckId, {
        slides: draft.slides,
        deckConfig: draft.deckConfig,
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
  }, [deckId, editable, sessionId, draftRef]);

  // Seed last-saved snapshot whenever a fresh deck loads.
  useEffect(() => {
    lastSavedRef.current = JSON.stringify(draftRef.current);
    dirtyRef.current = false;
    setStatus("saved"); // eslint-disable-line react-hooks/set-state-in-effect
  }, [deckId, draftRef]);

  // Interval autosave.
  useEffect(() => {
    if (deckId == null || !editable) return;
    const timer = window.setInterval(() => { void flush(); }, AUTOSAVE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [deckId, editable, flush]);

  // An editor can be open and idle longer than the token's remaining life; keep it refreshed so
  // the unload save below still authenticates.
  useEffect(() => {
    if (deckId == null || !editable) return;
    return keepTokenFreshForUnload();
  }, [deckId, editable]);

  // Best-effort save on page leave via keepalive.
  useEffect(() => {
    if (deckId == null || !editable) return;
    const handler = () => {
      if (!dirtyRef.current || !sessionId) return;
      const snapshot = JSON.stringify(draftRef.current);
      if (snapshot === lastSavedRef.current) return;
      keepaliveSave(deckId, draftRef.current, sessionId);
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [deckId, editable, sessionId, draftRef]);

  return { status, markDirty, flush };
}
