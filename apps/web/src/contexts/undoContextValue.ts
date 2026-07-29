import { createContext } from "react";

export interface UndoContextValue {
  /**
   * Defers a destructive action by ten seconds, showing an undo bar for the duration.
   *
   * This is deliberately *not* an undo stack. Nothing is executed and then reversed: the action is
   * simply held and either runs when the window closes or never runs at all. That is what makes it
   * safe for operations the server cannot reverse, which is most deletes here.
   */
  runUndoable: (options: {
    /** Shown in the bar, e.g. "Document deleted". */
    message: string;
    commit: () => Promise<unknown> | unknown;
    /** Optional cleanup when the user does undo (e.g. restoring a list). */
    rollback?: () => void;
  }) => void;
}

/* Lives apart from the provider so that file exports only components (react-refresh). */
export const undoContext = createContext<UndoContextValue | null>(null);
