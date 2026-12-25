import { useCallback, useMemo, useState } from "react";

/** Matches the API's per-request approval limit. */
export const MAX_APPROVAL_SELECTION = 500;

/**
 * Selection of pending students for bulk approval. The selection is always intersected with the
 * rows currently listed, so a student who left the list (approved elsewhere, deleted, filtered
 * out) can never be sent with the next approval.
 */
export function usePendingSelection(listedIds: number[]) {
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const listed = useMemo(() => new Set(listedIds), [listedIds]);
  const selectedIds = useMemo(() => [...picked].filter((id) => listed.has(id)), [picked, listed]);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);

  const toggle = useCallback((id: number) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else if (next.size < MAX_APPROVAL_SELECTION) next.add(id);
      return next;
    });
  }, []);
  const allSelected = listedIds.length > 0 && selectedIds.length === Math.min(listedIds.length, MAX_APPROVAL_SELECTION);
  const toggleAll = useCallback(() => {
    setPicked(allSelected ? new Set() : new Set(listedIds.slice(0, MAX_APPROVAL_SELECTION)));
  }, [allSelected, listedIds]);
  const clear = useCallback(() => setPicked(new Set()), []);

  return { selectedIds, isSelected: (id: number) => selected.has(id), toggle, toggleAll, allSelected, clear };
}

export type PendingSelection = ReturnType<typeof usePendingSelection>;
