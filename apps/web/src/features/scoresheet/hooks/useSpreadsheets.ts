// Hooks for cell-save queuing and column drag-and-drop in score sheets.
import { useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useCallback } from "react";
import { applyFormulas } from "../../../utils/scoreSheet";
import { SheetFull } from "../../../shared/models/SheetFull";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { qk } from "../../../shared/queryKeys";
import { useAutoVersion } from "./useAutoVersion";

export function useCellSaveQueue(activeSheetId: number | null) {
  const qc = useQueryClient();
  const [savingCell, setSavingCell] = useState(false);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const { scheduleVersion } = useAutoVersion(activeSheetId);

  const handleCellSave = useCallback(
    (rowId: number, colId: number, value: string) => {
      if (!activeSheetId) return;

      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (prev) => {
        if (!prev) return prev;
        const updated: SheetFull = {
          ...prev,
          rows: prev.rows.map((r) =>
            r.id !== rowId
              ? r
              : {
                  ...r,
                  computedCells: applyFormulas(
                    { ...r.computedCells, [colId]: value },
                    prev.columns,
                  ),
                },
          ),
        };
        // Schedule an auto-version with the latest snapshot
        scheduleVersion(updated);
        return updated;
      });

      saveQueue.current = saveQueue.current.then(async () => {
        setSavingCell(true);
        try {
          await scoreSheetService.setCell(rowId, colId, value);
        } finally {
          setSavingCell(false);
        }
      });
    },
    [qc, activeSheetId, scheduleVersion],
  );

  return { savingCell, handleCellSave };
}

export function useColumnDragDrop(
  sheet: SheetFull | null,
  activeSheetId: number | null,
) {
  const qc = useQueryClient();
  const [dragColId, setDragColId] = useState<number | null>(null);
  const [dragOverColId, setDragOverColId] = useState<number | null>(null);

  const handleColDrop = useCallback(
    async (targetId: number) => {
      if (!sheet || !dragColId || dragColId === targetId) return;

      const cols = [...sheet.columns].sort((a, b) => a.position - b.position);
      const from = cols.findIndex((c) => c.id === dragColId);
      const to = cols.findIndex((c) => c.id === targetId);
      const reordered = [...cols];
      const [m] = reordered.splice(from, 1);
      reordered.splice(to, 0, m);
      const withPos = reordered.map((c, i) => ({ ...c, position: i }));

      // Cancel any in-flight refetch so it doesn't overwrite the optimistic update.
      await qc.cancelQueries({ queryKey: qk.sheet(activeSheetId!) });
      const previous = qc.getQueryData<SheetFull>(qk.sheet(activeSheetId!));

      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
        p ? { ...p, columns: withPos } : p,
      );
      setDragColId(null);
      setDragOverColId(null);

      try {
        await scoreSheetService.reorderColumns(sheet.id, withPos.map((c) => c.id));
      } catch {
        // Roll back to the state before the optimistic update.
        if (previous) qc.setQueryData(qk.sheet(activeSheetId!), previous);
      }
    },
    [qc, sheet, dragColId, activeSheetId],
  );

  return { dragColId, dragOverColId, setDragColId, setDragOverColId, handleColDrop };
}
