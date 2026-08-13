import { useCallback, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { DeckDraft } from "../../hooks";

const MAX_HISTORY_ENTRIES = 80;
const COALESCE_WINDOW_MS = 900;

interface UseDeckHistoryOptions {
  draftRef: MutableRefObject<DeckDraft>;
  setDraft: Dispatch<SetStateAction<DeckDraft>>;
  markDirty: () => void;
  setSelectedIds: Dispatch<SetStateAction<string[]>>;
  setActiveIndex: Dispatch<SetStateAction<number>>;
}

interface HistoryState {
  canUndo: boolean;
  canRedo: boolean;
}

interface UseDeckHistoryResult {
  historyState: HistoryState;
  commit: (next: DeckDraft, coalesceKey?: string) => void;
  beginGesture: () => void;
  endGesture: () => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
}

/**
 * Owns bounded draft history for the deck editor. Draft application remains synchronized through
 * the caller-provided ref and state setter so autosave and canvas rendering always observe the
 * same snapshot.
 */
export function useDeckHistory({
  draftRef,
  setDraft,
  markDirty,
  setSelectedIds,
  setActiveIndex,
}: UseDeckHistoryOptions): UseDeckHistoryResult {
  const undoStackRef = useRef<DeckDraft[]>([]);
  const redoStackRef = useRef<DeckDraft[]>([]);
  const historyGroupRef = useRef<{ key: string; touchedAt: number } | null>(null);
  const gestureRef = useRef<{ pushed: boolean } | null>(null);
  const [historyState, setHistoryState] = useState<HistoryState>({ canUndo: false, canRedo: false });

  const reset = useCallback(() => {
    undoStackRef.current = [];
    redoStackRef.current = [];
    historyGroupRef.current = null;
    gestureRef.current = null;
    setHistoryState({ canUndo: false, canRedo: false });
  }, []);

  const commit = useCallback((next: DeckDraft, coalesceKey?: string) => {
    const now = Date.now();
    const currentGroup = historyGroupRef.current;
    const gesture = gestureRef.current;
    /* Inside a gesture only the first commit records history: everything from
       pointer-down to pointer-up is a single step. Outside one, fall back to
       the time window, which is what keeps a burst of typing from filling the stack. */
    const coalesced = gesture
      ? gesture.pushed
      : coalesceKey
        && currentGroup?.key === coalesceKey
        && now - currentGroup.touchedAt < COALESCE_WINDOW_MS;
    if (!coalesced) {
      undoStackRef.current = [
        ...undoStackRef.current.slice(-(MAX_HISTORY_ENTRIES - 1)),
        structuredClone(draftRef.current),
      ];
    }
    if (gesture) gesture.pushed = true;
    historyGroupRef.current = coalesceKey ? { key: coalesceKey, touchedAt: now } : null;
    redoStackRef.current = [];
    draftRef.current = next;
    setDraft(next);
    setHistoryState({ canUndo: true, canRedo: false });
    markDirty();
  }, [draftRef, markDirty, setDraft]);

  /** Starts a pointer gesture; repeated calls keep the outer gesture intact. */
  const beginGesture = useCallback(() => {
    if (!gestureRef.current) gestureRef.current = { pushed: false };
  }, []);

  const endGesture = useCallback(() => {
    gestureRef.current = null;
    // The next non-gesture edit must not fold into the gesture's group.
    historyGroupRef.current = null;
  }, []);

  const undo = useCallback(() => {
    const previous = undoStackRef.current.pop();
    if (!previous) return;
    redoStackRef.current = [
      ...redoStackRef.current.slice(-(MAX_HISTORY_ENTRIES - 1)),
      structuredClone(draftRef.current),
    ];
    draftRef.current = previous;
    setDraft(previous);
    historyGroupRef.current = null;
    gestureRef.current = null;
    /* Keep the selection on elements that still exist. Clearing it outright
       meant undoing a move dropped the element you were adjusting, so the next
       undo had to be aimed by re-selecting it first. */
    setSelectedIds((ids) => {
      const alive = new Set(previous.slides.slides.flatMap((slide) => slide.elements.map((element) => element.id)));
      return ids.filter((id) => alive.has(id));
    });
    setActiveIndex((index) => Math.min(index, Math.max(0, previous.slides.slides.length - 1)));
    setHistoryState({
      canUndo: undoStackRef.current.length > 0,
      canRedo: redoStackRef.current.length > 0,
    });
    markDirty();
  }, [draftRef, markDirty, setActiveIndex, setDraft, setSelectedIds]);

  const redo = useCallback(() => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current = [
      ...undoStackRef.current.slice(-(MAX_HISTORY_ENTRIES - 1)),
      structuredClone(draftRef.current),
    ];
    draftRef.current = next;
    setDraft(next);
    historyGroupRef.current = null;
    gestureRef.current = null;
    setSelectedIds((ids) => {
      const alive = new Set(next.slides.slides.flatMap((slide) => slide.elements.map((element) => element.id)));
      return ids.filter((id) => alive.has(id));
    });
    setActiveIndex((index) => Math.min(index, Math.max(0, next.slides.slides.length - 1)));
    setHistoryState({
      canUndo: undoStackRef.current.length > 0,
      canRedo: redoStackRef.current.length > 0,
    });
    markDirty();
  }, [draftRef, markDirty, setActiveIndex, setDraft, setSelectedIds]);

  return { historyState, commit, beginGesture, endGesture, undo, redo, reset };
}
