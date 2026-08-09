// Hooks for cell-save queuing and column drag-and-drop in score sheets.
import { useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useCallback } from "react";
import { applyFormulas } from "../../../utils/scoreSheet";
import { SheetFull } from "../../../shared/models/SheetFull";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { qk } from "../../../shared/queryKeys";
import { useToast } from "../../../shared/hooks/useToast";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAutoVersion } from "./useAutoVersion";

export type CellSaveState = "idle" | "saving" | "error";

export function useCellSaveQueue(activeSheetId: number | null) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("scoresheet");
  const [saveState, setSaveState] = useState<CellSaveState>("idle");
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingCount = useRef(0);
  const latestFailedSave = useRef(0);
  const saveSequence = useRef(0);
  const { scheduleVersion } = useAutoVersion(activeSheetId);

  const handleCellSave = useCallback(
    (rowId: number, colId: number, value: string) => {
      if (!activeSheetId) return;

      const sequence = ++saveSequence.current;
      pendingCount.current += 1;
      if (latestFailedSave.current === 0) setSaveState("saving");

      // The updater must stay pure — React can call it more than once, which would schedule the
      // auto-version repeatedly. Capture the new snapshot and schedule it after the write instead.
      let updatedSnapshot: SheetFull | null = null;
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
        updatedSnapshot = updated;
        return updated;
      });
      // Schedule an auto-version with the latest snapshot
      if (updatedSnapshot) scheduleVersion(updatedSnapshot);

      saveQueue.current = saveQueue.current.then(async () => {
        try {
          await scoreSheetService.setCell(rowId, colId, value);
          if (sequence > latestFailedSave.current) {
            latestFailedSave.current = 0;
            setSaveState(pendingCount.current > 1 ? "saving" : "idle");
          }
        } catch (err) {
          // The optimistic edit above is now wrong (save was rejected, e.g. sheet locked).
          // Surface the reason and refetch so the grid reverts to the server's truth.
          const status = (err as { status?: number } | null)?.status;
          showToast(status === 423 ? t("toasts.lockedAction") : t("toasts.actionFailed"), false);
          qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
          latestFailedSave.current = sequence;
          setSaveState("error");
        } finally {
          pendingCount.current -= 1;
          if (pendingCount.current === 0 && latestFailedSave.current === 0) {
            setSaveState("idle");
          }
        }
      });
    },
    [qc, activeSheetId, scheduleVersion, showToast, t],
  );

  return { savingCell: saveState === "saving", saveState, handleCellSave };
}

export function useRowInfoSave(activeSheetId: number | null) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("scoresheet");

  const handleRowInfoSave = useCallback(
    async (rowId: number, studentName: string | null, indexNumber: string | null) => {
      if (!activeSheetId) return;
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          rows: prev.rows.map((r) =>
            r.id !== rowId ? r : { ...r, studentName, indexNumber },
          ),
        };
      });
      try {
        await scoreSheetService.updateRow(rowId, { studentName, indexNumber });
      } catch (err) {
        const status = (err as { status?: number } | null)?.status;
        showToast(status === 423 ? t("toasts.lockedAction") : t("toasts.actionFailed"), false);
        qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
      }
    },
    [qc, activeSheetId, showToast, t],
  );

  return { handleRowInfoSave };
}

export function useColumnDragDrop(
  sheet: SheetFull | null,
  activeSheetId: number | null,
) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("scoresheet");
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
      } catch (err) {
        // Roll back to the state before the optimistic update, and tell the user why.
        if (previous) qc.setQueryData(qk.sheet(activeSheetId!), previous);
        const status = (err as { status?: number } | null)?.status;
        showToast(status === 423 ? t("toasts.lockedAction") : t("toasts.actionFailed"), false);
      }
    },
    [qc, sheet, dragColId, activeSheetId, showToast, t],
  );

  return { dragColId, dragOverColId, setDragColId, setDragOverColId, handleColDrop };
}
