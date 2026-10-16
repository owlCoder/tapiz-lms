import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { undoContext, type UndoContextValue } from "./undoContextValue";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

/** How long the user has to change their mind before the action actually runs. */
const UNDO_WINDOW_MS = 10_000;

interface PendingAction {
  id: number;
  message: string;
  /** Runs when the window closes without an undo. */
  commit: () => Promise<unknown> | unknown;
  /** Optional cleanup when the user does undo (e.g. restoring a list). */
  rollback?: () => void;
}

export function UndoProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<PendingAction | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextId = useRef(1);
  /*
   * The pending action is mirrored into a ref so the flush-on-unmount effect below can reach the
   * current value without listing `pending` as a dependency, which would re-run (and therefore
   * flush) on every new action.
   */
  const pendingRef = useRef<PendingAction | null>(null);
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  /** Runs the held action now and closes the bar. */
  const flush = useCallback((action: PendingAction) => {
    clearTimer();
    setPending((current) => (current?.id === action.id ? null : current));
    void action.commit();
  }, []);

  const runUndoable = useCallback<UndoContextValue["runUndoable"]>((options) => {
    /*
     * A second destructive action while one is still pending commits the first immediately rather
     * than dropping it. Queuing would let two bars stack up, and discarding would silently cancel
     * a delete the user already asked for.
     */
    const previous = pendingRef.current;
    if (previous) flush(previous);

    const action: PendingAction = { id: nextId.current++, ...options };
    setPending(action);
    timerRef.current = setTimeout(() => flush(action), UNDO_WINDOW_MS);
  }, [flush]);

  const undo = () => {
    if (!pending) return;
    clearTimer();
    pending.rollback?.();
    setPending(null);
  };

  /*
   * A pending action must not be lost when the app unmounts (navigation away, tab close). The user
   * asked for it and simply did not undo, so the honest outcome is to run it.
   */
  useEffect(() => () => {
    clearTimer();
    const current = pendingRef.current;
    if (current) void current.commit();
  }, []);

  const value = useMemo(() => ({ runUndoable }), [runUndoable]);

  return (
    <undoContext.Provider value={value}>
      {children}
      {pending && <UndoBar key={pending.id} message={pending.message} onUndo={undo} />}
    </undoContext.Provider>
  );
}

/**
 * The undo affordance.
 *
 * Built here rather than as a toast variant because the design system's `showToast` takes only a
 * message and a duration, with no slot for an action button.
 */
function UndoBar({ message, onUndo }: { message: string; onUndo: () => void }) {
  const { t } = useTranslation("common");
  const [remaining, setRemaining] = useState(Math.ceil(UNDO_WINDOW_MS / 1000));

  useEffect(() => {
    const tick = setInterval(() => setRemaining((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(tick);
  }, []);

  return (
    <div
      // `status`, not `alert`: this is not an error, and `alert` interrupts screen readers mid-flow.
      role="status"
      className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-border/70 bg-ink-100 px-4 py-2.5 shadow-lg"
    >
      <span className="text-xs-plus text-txt-2">{message}</span>
      <button
        type="button"
        onClick={onUndo}
        className="rounded-lg px-2 py-1 text-xs-plus font-semibold text-txt-2 transition-colors hover:bg-(--tapiz-bg-surface-muted)"
      >
        {t("undo.action", { seconds: remaining })}
      </button>
    </div>
  );
}

