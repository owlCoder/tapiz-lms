import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { env } from "../../../lib/env";
import { deckService } from "@tapizlabs/sdk/decks";
import { keepTokenFreshForUnload } from "@tapizlabs/sdk/auth";
import { sendKeepaliveRequest } from "../../../lib/keepaliveTransport";
import type { DeckContent, DeckConfig } from "../models";

const AUTOSAVE_INTERVAL_MS = 30 * 1000;

/**
 * Best-effort save on page leave, same approach as documents: a normal async XHR is not guaranteed
 * to complete during `beforeunload`, so this uses a `keepalive` fetch. The server still validates
 * the lease.
 */
function keepaliveSave(deckId: number, draft: DeckDraft, sessionId: string): void {
  sendKeepaliveRequest(`${env.restApiUrl}/decks/${deckId}`, "PATCH", {
    slides: draft.slides,
    deckConfig: draft.deckConfig,
    editingSessionId: sessionId,
  });
}

export type DeckSaveStatus = "saved" | "saving" | "dirty" | "conflict";

/** `stale`: stored, but newer edits arrived while the request was in flight. */
type SaveOutcome = "saved" | "stale" | "failed";

export interface DeckDraft {
  slides: DeckContent;
  deckConfig: DeckConfig;
}

interface UseDeckAutosaveResult {
  status: DeckSaveStatus;
  /** Marks the draft dirty so the next tick will persist it. Cheap — safe to call per pointer move. */
  markDirty: () => void;
  /**
   * Saves pending edits now, waiting for a save already in flight. Resolves true only once the latest
   * edit is confirmed stored (or there was nothing to store); false when it could not be saved.
   * Never rejects, so fire-and-forget callers need no catch.
   */
  flush: () => Promise<boolean>;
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

  /*
   * `revisionRef` counts edits; a save only clears "dirty" when no edit arrived while it was in
   * flight. Clearing it unconditionally used to mark text typed during a slow save as saved, so
   * neither the next tick nor the unload save ever sent it. `generationRef` changes whenever another
   * deck loads, so a late response for the previous one cannot touch this one's state.
   */
  const revisionRef = useRef(0);
  const generationRef = useRef(0);
  const inflightRef = useRef<Promise<SaveOutcome> | null>(null);
  // A queued callback belongs to the entity and lease that created it. Never let it read a
  // replacement draft after awaiting a request from the previous editor.
  const operation = useMemo(() => ({ deckId, draftRef, sessionId, editable }), [deckId, draftRef, sessionId, editable]);
  const activeOperationRef = useRef<typeof operation | null>(null);
  useEffect(() => {
    activeOperationRef.current = operation;
    return () => { activeOperationRef.current = null; };
  }, [operation]);

  const markDirty = useCallback(() => {
    // Counted on every change, even while already dirty: an in-flight save compares it to tell the
    // edits it carried from edits made while it was on the wire.
    revisionRef.current++;
    if (dirtyRef.current) return; // already dirty — avoid a setState per pointer move
    dirtyRef.current = true;
    setStatus((s) => (s === "conflict" ? s : "dirty"));
  }, []);

  const saveOnce = useCallback(async (): Promise<SaveOutcome> => {
    if (activeOperationRef.current !== operation) return "failed";
    if (!dirtyRef.current) return "saved";
    if (deckId == null || !editable || !sessionId) return "failed";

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
      await deckService.update(deckId, {
        slides: draft.slides,
        deckConfig: draft.deckConfig,
        editingSessionId: sessionId,
      });
      if (activeOperationRef.current !== operation || generation !== generationRef.current) return "failed";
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
      const err = e as { status?: number; response?: { status?: number } };
      const httpStatus = err?.status ?? err?.response?.status;
      setStatus(httpStatus === 409 ? "conflict" : "dirty");
      return "failed";
    }
  }, [deckId, editable, sessionId, draftRef, operation]);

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

  // Seed last-saved snapshot whenever a fresh deck loads.
  useEffect(() => {
    generationRef.current++;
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
