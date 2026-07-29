import { useContext } from "react";
import { undoContext, type UndoContextValue } from "../../contexts/undoContextValue";

/**
 * Access to the deferred-action ("Undo") window.
 *
 * Split out of `UndoContext.tsx` so that file exports only components, which is what react-refresh
 * needs to hot-reload the provider without dropping a pending action.
 */
export function useUndoableAction(): UndoContextValue {
  const context = useContext(undoContext);
  if (!context) throw new Error("useUndoableAction must be used within UndoProvider");
  return context;
}
