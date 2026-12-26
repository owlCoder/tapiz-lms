import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Trash } from "@tapizlabs/ui";
import type { Column } from "../../../shared/models/Column";
import type { SheetFull } from "../../../shared/models/SheetFull";
import type { SheetSummary } from "../../../shared/models/SheetSummary";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { applyFormulas, exportScoreSheetPdf } from "../../../utils/scoreSheet";
import { fetchAndDownloadExport } from "../../../lib/exportApi";
import { mapWithConcurrency } from "../../../utils/concurrency";
import { qk } from "../../../shared/queryKeys";
import { useToast } from "../../../shared/hooks/useToast";
import { env } from "../../../lib/env";
import type { Confirm } from "./useSheetDialogState";
import { getApiErrorCode, useApiError } from "../../../shared/hooks/useApiError";

const PDF_API = env.pdfApiUrl;

interface SheetMutationsOptions {
  activeSheetId: number | null;
  subjectId: number | null;
  sheet: SheetFull | null;
  setActiveSheetId: (id: number | null) => void;
  setConfirm: (c: Confirm | null) => void;
  setEditingCol: (col: Column | null) => void;
  setShowAddCol: (v: boolean) => void;
  setShowNewSheet: (v: boolean) => void;
  setExportingPdf: (v: boolean) => void;
  setExportingExcel: (v: boolean) => void;
  setShowExportDialog: (v: boolean) => void;
}

export function useSheetMutations({
  activeSheetId,
  subjectId,
  sheet,
  setActiveSheetId,
  setConfirm,
  setEditingCol,
  setShowAddCol,
  setShowNewSheet,
  setExportingPdf,
  setExportingExcel,
  setShowExportDialog,
}: SheetMutationsOptions) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("scoresheet");

  const { resolveApiError } = useApiError();

  const reportError = useCallback((err: unknown) => {
    // Refused deletes need their own explanation, not the generic failure.
    if (getApiErrorCode(err) === "POINTS_RETAINED") {
      showToast(resolveApiError(err), false);
      return;
    }
    const status = (err as { status?: number } | null)?.status;
    showToast(status === 423 ? t("toasts.lockedAction") : t("toasts.actionFailed"), false);
  }, [showToast, t, resolveApiError]);

  const handleRenameCol = useCallback(async (id: number, name: string) => {
    try {
      await scoreSheetService.updateColumn(id, { name });
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
        p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, name } : c) } : p);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError]);

  const handleRenameSheet = useCallback(async (rawName: string) => {
    const name = rawName.trim();
    if (!activeSheetId || !name || name === sheet?.name) return;
    try {
      await scoreSheetService.rename(activeSheetId, name);
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (p) => p ? { ...p, name } : p);
      if (subjectId) qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId), (list) => list?.map((s) => s.id === activeSheetId ? { ...s, name } : s));
      showToast(t("toasts.sheetRenamed"), true);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, subjectId, sheet?.name, showToast, t, reportError]);

  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => {
    try {
      await scoreSheetService.updateColumn(id, { isHidden });
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
        p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, isHidden } : c) } : p);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError]);

  const handleDeleteCol = useCallback((id: number) => {
    setConfirm({
      title: t("confirm.deleteColTitle"),
      description: t("confirm.deleteColDesc", { name: sheet?.columns.find((c) => c.id === id)?.name ?? "" }),
      icon: <Trash size={18} className="text-warn" />,
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        try {
          await scoreSheetService.deleteColumn(id);
          qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
            p ? { ...p, columns: p.columns.filter((c) => c.id !== id) } : p);
          showToast(t("toasts.columnDeleted"), true);
        } catch (err) { reportError(err); }
      },
    });
  }, [t, qc, activeSheetId, sheet?.columns, showToast, reportError, setConfirm]);

  const handleDeleteRow = useCallback((id: number) => {
    setConfirm({
      title: t("confirm.deleteRowTitle"), description: t("confirm.deleteRowDesc"),
      icon: <Trash size={18} className="text-warn" />, danger: true,
      onConfirm: async () => {
        setConfirm(null);
        try {
          await scoreSheetService.deleteRow(id);
          qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
            p ? { ...p, rows: p.rows.filter((r) => r.id !== id) } : p);
        } catch (err) { reportError(err); }
      },
    });
  }, [t, qc, activeSheetId, reportError, setConfirm]);

  const handleEditCol = useCallback(async (
    colId: number,
    updates: {
      name: string; type: string; maxPoints: number | null; passThreshold: number | null;
      formula: string | null; studentVisible: boolean; releaseAt: string | null;
    },
  ) => {
    try {
      await scoreSheetService.updateColumn(colId, {
        name: updates.name, maxPoints: updates.maxPoints, passThreshold: updates.passThreshold,
        formula: updates.formula, studentVisible: updates.studentVisible, releaseAt: updates.releaseAt,
      });
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (prev) => {
        if (!prev) return prev;
        const cols = prev.columns.map((c) => c.id === colId ? { ...c, ...updates, type: updates.type as Column["type"] } : c);
        return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
      });
      setEditingCol(null);
      showToast(t("toasts.columnUpdated"), true);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, showToast, t, reportError, setEditingCol]);

  const handleAddColumn = useCallback(async (name: string, type: string, maxPoints: number | null, passThreshold: number | null, formula: string | null) => {
    if (!activeSheetId) return;
    setShowAddCol(false);
    try {
      const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, passThreshold, formula);
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (prev) => {
        if (!prev) return prev;
        const cols = [...prev.columns, res.data];
        return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
      });
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError, setShowAddCol]);

  const handleUnhideAll = useCallback(async () => {
    if (!sheet) return;
    try {
      await mapWithConcurrency(sheet.columns.filter((c) => c.isHidden), 4, (c) => scoreSheetService.updateColumn(c.id, { isHidden: false }));
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
        p ? { ...p, columns: p.columns.map((c) => ({ ...c, isHidden: false })) } : p);
    } catch (err) { reportError(err); }
  }, [qc, sheet, activeSheetId, reportError]);

  const handleImportStudents = useCallback(async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.importStudents(activeSheetId);
      const { added, updated } = res.data;
      const msg = added > 0 && updated > 0
        ? t("toasts.importBoth", { added, updated })
        : added > 0
          ? t("toasts.importAdded", { count: added })
          : updated > 0
            ? t("toasts.importUpdated", { count: updated })
            : t("toasts.importNone");
      showToast(msg, added > 0 || updated > 0);
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch { showToast(t("toasts.importError"), false); }
  }, [qc, activeSheetId, showToast, t]);

  const handleCopyColumns = useCallback(async (sourceSheetId: number) => {
    if (!activeSheetId) return false;
    try {
      const res = await scoreSheetService.copyColumns(activeSheetId, sourceSheetId);
      const { copied, skipped } = res.data;
      const msg = copied > 0
        ? (skipped > 0
          ? t("toasts.copyColumnsPartial", { copied, skipped })
          : t("toasts.copyColumnsDone", { count: copied }))
        : t("toasts.copyColumnsNone");
      showToast(msg, copied > 0);
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
      return true;
    } catch (err) { reportError(err); return false; }
  }, [qc, activeSheetId, showToast, t, reportError]);

  const handleCreateSheet = useCallback(async (name: string, year: string) => {
    if (!subjectId) return;
    setShowNewSheet(false);
    const res = await scoreSheetService.create(subjectId, name, year);
    qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId), (p) => [res.data, ...(p ?? [])]);
    setActiveSheetId(res.data.id);
  }, [qc, subjectId, setActiveSheetId, setShowNewSheet]);

  const handleExcelExport = useCallback(async () => {
    if (!sheet) return;
    setExportingExcel(true);
    try {
      await fetchAndDownloadExport(
        `${env.excelApiUrl}/api/excel/score-sheet`,
        {
          sheetName: sheet.name, subjectName: sheet.name, academicYear: sheet.academicYear,
          columns: sheet.columns.filter((c) => !c.isHidden).map((c) => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, isHidden: c.isHidden })),
          rows: sheet.rows.map((r) => ({ studentName: r.studentName, indexNumber: r.indexNumber, computedCells: r.computedCells })),
        },
        `${sheet.name}_${sheet.academicYear}.xlsx`,
      );
      showToast(t("toasts.xlsxCreated"), true);
    } catch { showToast(t("toasts.xlsxError"), false); }
    finally { setExportingExcel(false); }
  }, [sheet, showToast, t, setExportingExcel]);

  const handlePdfExport = useCallback(() => {
    if (!sheet) return;
    setShowExportDialog(true);
  }, [sheet, setShowExportDialog]);

  const handlePdfExportConfirm = useCallback(async (exportColumns: string[], title?: string, printFriendly?: boolean) => {
    if (!sheet) return;
    setExportingPdf(true);
    try {
      await exportScoreSheetPdf({ ...sheet, rows: sheet.rows }, PDF_API, exportColumns, title, printFriendly);
      showToast(t("toasts.pdfCreated"), true);
    } catch { showToast(t("toasts.pdfError"), false); }
    finally {
      setExportingPdf(false);
      setShowExportDialog(false);
    }
  }, [sheet, showToast, t, setExportingPdf, setShowExportDialog]);

  const handleRefetchSheet = useCallback(async () => {
    if (!activeSheetId) return;
    await qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
  }, [qc, activeSheetId]);

  const handleLockToggle = useCallback(async (currentlyLocked: boolean) => {
    if (!activeSheetId) return;
    try {
      if (currentlyLocked) {
        await scoreSheetService.unlock(activeSheetId);
      } else {
        await scoreSheetService.lock(activeSheetId);
      }
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (p) =>
        p ? { ...p, isLocked: !currentlyLocked } : p,
      );
      showToast(currentlyLocked ? t("toasts.unlocked") : t("toasts.locked"), true);
    } catch {
      showToast(t("toasts.lockError"), false);
    }
  }, [qc, activeSheetId, showToast, t]);

  return {
    showToast,
    handleRenameCol, handleRenameSheet, handleToggleHide,
    handleDeleteCol, handleDeleteRow, handleEditCol,
    handleAddColumn, handleUnhideAll, handleImportStudents,
    handleCopyColumns, handleCreateSheet,
    handleExcelExport, handlePdfExport, handlePdfExportConfirm, handleRefetchSheet, handleLockToggle,
  };
}
