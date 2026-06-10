// Hook encapsulating all data-mutation actions for the score-sheets page.
import { useCallback, useState, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { Trash } from "@tapizlabs/ui"; 
import { Column } from "../../../shared/models/Column";
import { SheetFull } from "../../../shared/models/SheetFull";
import { SheetSummary } from "../../../shared/models/SheetSummary";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { excelService } from "@tapizlabs/sdk/score-sheets";
import { applyFormulas, exportScoreSheetPdf } from "../../../utils/scoreSheet";
import { qk } from "../../../shared/queryKeys";
import { useToast } from "../../../shared/hooks/useToast";
import { env } from "../../../lib/env";

const PDF_API = env.pdfApiUrl;

interface Confirm {
  title: string;
  description: string;
  onConfirm: () => void;
  icon?: ReactNode;
  danger?: boolean;
}

export function useSheetActions(
  activeSheetId: number | null,
  subjectId: number | null,
  sheet: SheetFull | null,
  sheets: SheetSummary[],
  setActiveSheetId: (id: number | null) => void,
) {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const { t } = useNamespace("scoresheet");

  // Surfaces mutation failures the user would otherwise never see. A 423 means the sheet is
  // locked; anything else is a generic failure. Returns nothing — callers just `catch(reportError)`.
  const reportError = useCallback((err: unknown) => {
    const status = (err as { status?: number } | null)?.status;
    showToast(status === 423 ? t("toasts.lockedAction") : t("toasts.actionFailed"), false);
  }, [showToast, t]);

  const [confirm, setConfirm]           = useState<Confirm | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [editingCol, setEditingCol]     = useState<Column | null>(null);
  const [showAddCol, setShowAddCol]     = useState(false);
  const [showNewSheet, setShowNewSheet] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showHistory, setShowHistory]   = useState(false);

  const handleRenameCol = useCallback(async (id: number, name: string) => {
    try {
      await scoreSheetService.updateColumn(id, { name });
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
        p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, name } : c) } : p);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError]);

  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => {
    try {
      await scoreSheetService.updateColumn(id, { isHidden });
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
        p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, isHidden } : c) } : p);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError]);

  const handleDeleteCol = useCallback((id: number) => {
    setConfirm({
      title: t("confirm.deleteColTitle"), description: t("confirm.deleteColDesc"),
      icon: <Trash size={18} className="text-red-600" />, 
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
  }, [t, qc, activeSheetId, showToast, reportError]);

  const handleDeleteRow = useCallback((id: number) => {
    setConfirm({
      title: t("confirm.deleteRowTitle"), description: t("confirm.deleteRowDesc"),
      icon: <Trash size={18} className="text-red-600" />, danger: true,
      onConfirm: async () => {
        setConfirm(null);
        try {
          await scoreSheetService.deleteRow(id);
          qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
            p ? { ...p, rows: p.rows.filter((r) => r.id !== id) } : p);
        } catch (err) { reportError(err); }
      },
    });
  }, [t, qc, activeSheetId, reportError]);

  const handleEditCol = useCallback(async (
    colId: number,
    updates: { name: string; type: string; maxPoints: number | null; formula: string | null },
  ) => {
    try {
      await scoreSheetService.updateColumn(colId, { name: updates.name, maxPoints: updates.maxPoints, formula: updates.formula });
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (prev) => {
        if (!prev) return prev;
        const cols = prev.columns.map((c) => c.id === colId ? { ...c, ...updates, type: updates.type as Column["type"] } : c);
        return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
      });
      setEditingCol(null);
      showToast(t("toasts.columnUpdated"), true);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, showToast, t, reportError]);

  const handleAddColumn = useCallback(async (name: string, type: string, maxPoints: number | null, formula: string | null) => {
    if (!activeSheetId) return;
    setShowAddCol(false);
    try {
      const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, formula);
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (prev) => {
        if (!prev) return prev;
        const cols = [...prev.columns, res.data];
        return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
      });
      // Safety net: reconcile with server truth so the new column always appears even if the
      // optimistic merge above missed (e.g. cache was empty / a concurrent edit landed).
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError]);

  const handleUnhideAll = useCallback(async () => {
    if (!sheet) return;
    try {
      await Promise.all(sheet.columns.filter((c) => c.isHidden).map((c) => scoreSheetService.updateColumn(c.id, { isHidden: false })));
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
        ? `Uvezeno ${added} studenata, ažurirani podaci za ${updated}.`
        : added > 0
          ? `Uvezeno ${added} studenata.`
          : updated > 0
            ? `Podaci ažurirani za ${updated} studenata.`
            : "Svi studenti su već u tabeli.";
      showToast(msg, added > 0 || updated > 0);
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch { showToast("Greška pri uvozu studenata.", false); }
  }, [qc, activeSheetId, showToast]);

  const handleAddRow = useCallback(async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.addRow(activeSheetId);
      qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (p) =>
        p ? { ...p, rows: [...p.rows, { ...res.data, computedCells: {} }] } : p);
    } catch (err) { reportError(err); }
  }, [qc, activeSheetId, reportError]);

  const handleDeleteSheet = useCallback((sheetId: number) => {
    setConfirm({
      title: t("confirm.deleteSheetTitle"), description: t("confirm.deleteSheetDesc"),
      icon: <Trash size={18} className="text-red-600" />, danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.delete(sheetId);
        qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId!), (p) => p?.filter((x) => x.id !== sheetId));
        if (activeSheetId === sheetId)
          setActiveSheetId(sheets.find((x) => x.id !== sheetId)?.id ?? null);
      },
    });
  }, [t, qc, subjectId, activeSheetId, setActiveSheetId, sheets]);

  const handleCreateSheet = useCallback(async (name: string, year: string) => {
    if (!subjectId) return;
    setShowNewSheet(false);
    const res = await scoreSheetService.create(subjectId, name, year);
    qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId), (p) => [res.data, ...(p ?? [])]);
    setActiveSheetId(res.data.id);
  }, [qc, subjectId, setActiveSheetId]);

  const handleExcelExport = useCallback(async () => {
    if (!sheet) return;
    setExportingExcel(true);
    try {
      await excelService.exportScoreSheet(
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
  }, [sheet, showToast, t]);

  const [showExportDialog, setShowExportDialog] = useState(false);

  const handlePdfExport = useCallback(() => {
    if (!sheet) return;
    setShowExportDialog(true);
  }, [sheet]);

  const handlePdfExportConfirm = useCallback(async (exportColumns: string[]) => {
    if (!sheet) return;
    setExportingPdf(true);
    try {
      await exportScoreSheetPdf({ ...sheet, rows: sheet.rows }, PDF_API, exportColumns);
      showToast(t("toasts.pdfCreated"), true);
    } catch { showToast(t("toasts.pdfError"), false); }
    finally {
      setExportingPdf(false);
      setShowExportDialog(false);
    }
  }, [sheet, showToast, t]);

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
    confirm, setConfirm,
    exportingPdf, exportingExcel,
    editingCol, setEditingCol,
    showAddCol, setShowAddCol,
    showNewSheet, setShowNewSheet,
    showTransfer, setShowTransfer,
    showHistory, setShowHistory,
    handleRenameCol, handleToggleHide,
    handleDeleteCol, handleDeleteRow, handleEditCol,
    handleAddColumn, handleUnhideAll, handleImportStudents,
    handleAddRow, handleDeleteSheet, handleCreateSheet,
    handleExcelExport, handlePdfExport, handlePdfExportConfirm, handleRefetchSheet, handleLockToggle,
    showExportDialog, setShowExportDialog,
  };
}
