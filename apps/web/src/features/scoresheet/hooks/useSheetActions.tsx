// Hook encapsulating all data-mutation actions for the score-sheets page.
import { useCallback, useState, ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash } from "../../../shared/components/icons"; 
import { Column } from "../../../shared/models/Column";
import { SheetFull } from "../../../shared/models/SheetFull";
import { SheetSummary } from "../../../shared/models/SheetSummary";
import { scoreSheetService } from "../services/scoreSheetService";
import { applyFormulas, exportScoreSheetPdf } from "../../../utils/scoreSheet";
import { qk } from "../../../shared/queryKeys";
import { useToast } from "../../../shared/hooks/useToast";

const PDF_API   = import.meta.env.VITE_PDF_API_URL   ?? "https://evident-pdf-api.vercel.app";
const EXCEL_API = import.meta.env.VITE_EXCEL_API_URL ?? "https://evident-excel-api.vercel.app";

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
  const { toast, showToast } = useToast();

  const [confirm, setConfirm]           = useState<Confirm | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [editingCol, setEditingCol]     = useState<Column | null>(null);
  const [showAddCol, setShowAddCol]     = useState(false);
  const [showNewSheet, setShowNewSheet] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [showHistory, setShowHistory]   = useState(false);

  const handleRestoreVersion = useCallback(async (snapshot: SheetFull): Promise<void> => {
    if (!activeSheetId) return;
    try {
      await scoreSheetService.restoreSnapshot(activeSheetId, snapshot);
      // Invalidate so the grid re-fetches the fully restored state from the server.
      await qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
      showToast("Tabela je vracena na izabranu verziju.", true);
    } catch {
      // Fallback: update local cache so the user sees the result immediately.
      qc.setQueryData(qk.sheet(activeSheetId), snapshot);
      showToast("Tabela je vracena (lokalno). Osvježite stranicu radi sinhronizacije.", true);
    }
  }, [qc, activeSheetId, showToast]);

  const handleRenameCol = useCallback(async (id: number, name: string) => {
    await scoreSheetService.updateColumn(id, { name });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, name } : c) } : p);
  }, [qc, activeSheetId]);

  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => {
    await scoreSheetService.updateColumn(id, { isHidden });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, isHidden } : c) } : p);
  }, [qc, activeSheetId]);

  const handleDeleteCol = useCallback((id: number) => {
    setConfirm({
      title: "Brisanje kolone", description: "Ova akcija je trajna.",
      icon: <Trash size={18} className="text-red-600" />, 
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteColumn(id);
        qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
          p ? { ...p, columns: p.columns.filter((c) => c.id !== id) } : p);
        showToast("Kolona obrisana.", true);
      },
    });
  }, [qc, activeSheetId, showToast]);

  const handleDeleteRow = useCallback((id: number) => {
    setConfirm({
      title: "Brisanje reda", description: "Bice obrisan red i sve vrednosti.",
      icon: <Trash size={18} className="text-red-600" />, danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteRow(id);
        qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
          p ? { ...p, rows: p.rows.filter((r) => r.id !== id) } : p);
      },
    });
  }, [qc, activeSheetId]);

  const handleEditCol = useCallback(async (
    colId: number,
    updates: { name: string; type: string; maxPoints: number | null; formula: string | null },
  ) => {
    await scoreSheetService.updateColumn(colId, { name: updates.name, maxPoints: updates.maxPoints, formula: updates.formula });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (prev) => {
      if (!prev) return prev;
      const cols = prev.columns.map((c) => c.id === colId ? { ...c, ...updates, type: updates.type as Column["type"] } : c);
      return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
    });
    setEditingCol(null);
    showToast("Kolona ažurirana.", true);
  }, [qc, activeSheetId, showToast]);

  const handleAddColumn = useCallback(async (name: string, type: string, maxPoints: number | null, formula: string | null) => {
    if (!activeSheetId) return;
    setShowAddCol(false);
    const res = await scoreSheetService.addColumn(activeSheetId, name, type, maxPoints, formula);
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (prev) => {
      if (!prev) return prev;
      const cols = [...prev.columns, res.data];
      return { ...prev, columns: cols, rows: prev.rows.map((r) => ({ ...r, computedCells: applyFormulas({ ...r.computedCells }, cols) })) };
    });
  }, [qc, activeSheetId]);

  const handleUnhideAll = useCallback(async () => {
    if (!sheet) return;
    await Promise.all(sheet.columns.filter((c) => c.isHidden).map((c) => scoreSheetService.updateColumn(c.id, { isHidden: false })));
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => ({ ...c, isHidden: false })) } : p);
  }, [qc, sheet, activeSheetId]);

  const handleImportStudents = useCallback(async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.importStudents(activeSheetId);
      showToast(res.data.added === 0 ? "Svi studenti su vec u tabeli." : `Uvezeno ${res.data.added} studenata.`, res.data.added > 0);
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch { showToast("Greška pri uvozu studenata.", false); }
  }, [qc, activeSheetId, showToast]);

  const handleAddRow = useCallback(async () => {
    if (!activeSheetId) return;
    const res = await scoreSheetService.addRow(activeSheetId);
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (p) =>
      p ? { ...p, rows: [...p.rows, { ...res.data, computedCells: {} }] } : p);
  }, [qc, activeSheetId]);

  const handleDeleteSheet = useCallback((sheetId: number) => {
    setConfirm({
      title: "Obriši tabelu", description: "Biće obrisana cela tabela. Ova akcija je trajna.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.delete(sheetId);
        qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId!), (p) => p?.filter((x) => x.id !== sheetId));
        if (activeSheetId === sheetId)
          setActiveSheetId(sheets.find((x) => x.id !== sheetId)?.id ?? null);
      },
    });
  }, [qc, subjectId, activeSheetId, sheets, setActiveSheetId]);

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
      const r = await fetch(`${EXCEL_API}/api/excel/score-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName: sheet.name, subjectName: sheet.name, academicYear: sheet.academicYear,
          columns: sheet.columns.filter((c) => !c.isHidden).map((c) => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, isHidden: c.isHidden })),
          rows: sheet.rows.map((r) => ({ studentName: r.studentName, indexNumber: r.indexNumber, computedCells: r.computedCells })),
        }),
      });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a"); a.href = url; a.download = `${sheet.name}_${sheet.academicYear}.xlsx`; a.click();
      URL.revokeObjectURL(url);
      showToast("Excel sa podacima kreiran", true);
    } catch { showToast("Proverite vezu sa Evident XLSX API servisom", false); }
    finally { setExportingExcel(false); }
  }, [sheet, showToast]);

  const handlePdfExport = useCallback(async () => {
    if (!sheet) return;
    setExportingPdf(true);
    try {
      await exportScoreSheetPdf({ ...sheet, rows: sheet.rows }, PDF_API);
      showToast("PDF sa podacima kreiran", true);
    } catch { showToast("Proverite vezu sa Evident PDF API servisom", false); }
    finally { setExportingPdf(false); }
  }, [sheet, showToast]);

  const handleRefetchSheet = useCallback(async () => {
    if (!activeSheetId) return;
    await qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
  }, [qc, activeSheetId]);

  return {
    toast, showToast,
    confirm, setConfirm,
    exportingPdf, exportingExcel,
    editingCol, setEditingCol,
    showAddCol, setShowAddCol,
    showNewSheet, setShowNewSheet,
    showTransfer, setShowTransfer,
    showHistory, setShowHistory,
    handleRestoreVersion, handleRenameCol, handleToggleHide,
    handleDeleteCol, handleDeleteRow, handleEditCol,
    handleAddColumn, handleUnhideAll, handleImportStudents,
    handleAddRow, handleDeleteSheet, handleCreateSheet,
    handleExcelExport, handlePdfExport, handleRefetchSheet,
  };
}