// Assistant page for building and editing score sheets with columns, formulas, and versioning.
import { useQueryClient } from "@tanstack/react-query";
import React, { useState, useMemo, useCallback, ReactNode } from "react";
import { Table, Plus, History, Trash } from "../../components/icons";
import Layout from "../../components/layout/UILayout";
import { SheetActionBar } from "../../components/scoresheet/sheet/SheetActionBar";
import { SheetContent } from "../../components/scoresheet/sheet/SheetContent";
import { SheetList } from "../../components/scoresheet/sheet/SheetList";
import { SheetModalsRenderer } from "../../components/scoresheet/sheet/SheetModalsRenderer";
import { PageHeader } from "../../components/shared/PageHeader";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { Toast } from "../../components/ui/feedback/Toast";
import { applyFormulas, exportScoreSheetPdf } from "../../utils/scoreSheet";
import { useSheets, useSheet, qk } from "../../hooks/useQueries";
import { useCellSaveQueue, useColumnDragDrop } from "../../hooks/useSpreadsheets";
import { useToast } from "../../hooks/useToast";
import { Column } from "../../models/sheet/Column";
import { SheetFull } from "../../models/sheet/SheetFull";
import { SheetSummary } from "../../models/sheet/SheetSummary";
import { scoreSheetService } from "../../services/scoreSheetService";
import { Button } from "../../components/ui/forms/Button";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { VersionHistoryContent } from "../../components/scoresheet/VersionHistoryPanel";
import { BaseModal } from "../../components/ui/modals/BaseModal";

const PDF_API = import.meta.env.VITE_PDF_API_URL ?? "https://evident-pdf-api.vercel.app";
const EXCEL_API = import.meta.env.VITE_EXCEL_API_URL ?? "https://evident-excel-api.vercel.app";

export default function ScoreSheetsPage() {
  const qc = useQueryClient();
  const { toast, showToast } = useToast();

  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"grid" | "stats">("grid");
  const [showNewSheet, setShowNewSheet] = useState(false);
  const [showAddCol, setShowAddCol] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [editingCol, setEditingCol] = useState<Column | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; description: string; onConfirm: () => void, icon?: ReactNode, danger?: boolean } | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const { data: sheets = [], isLoading: loadingSheets } = useSheets(subjectId);
  const { data: rawSheet, isLoading: loadingSheet } = useSheet(activeSheetId);

  const sheet = useMemo<SheetFull | null>(() => {
    if (!rawSheet) return null;
    return {
      ...rawSheet,
      rows: rawSheet.rows.map((row) => ({
        ...row,
        computedCells: applyFormulas({ ...row.computedCells }, rawSheet.columns),
      })),
    };
  }, [rawSheet]);

  const visibleCols = useMemo(() => sheet?.columns.filter((c) => !c.isHidden) ?? [], [sheet?.columns]);
  const hiddenCount = useMemo(() => (sheet?.columns.length ?? 0) - visibleCols.length, [sheet?.columns, visibleCols]);

  const { savingCell, handleCellSave } = useCellSaveQueue(activeSheetId);
  const { dragOverColId, setDragColId, setDragOverColId, handleColDrop } = useColumnDragDrop(sheet, activeSheetId);

  const handleSubjectChange = (id: number | null) => {
    setSubjectId(id);
    setActiveSheetId(null);
    setShowHistory(false);
  };

  const handleRestoreVersion = useCallback((snapshot: import("../../models/sheet/SheetFull").SheetFull) => {
    if (!activeSheetId) return;

    qc.setQueryData(qk.sheet(activeSheetId), snapshot);
    showToast("Tabela je vraćena na izabranu verziju.", true);
  }, [qc, activeSheetId, showToast]);

  const handleRenameCol = useCallback(async (id: number, name: string) => {
    await scoreSheetService.updateColumn(id, { name });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, name } : c) } : p
    );
  }, [qc, activeSheetId]);

  const handleToggleHide = useCallback(async (id: number, isHidden: boolean) => {
    await scoreSheetService.updateColumn(id, { isHidden });
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
      p ? { ...p, columns: p.columns.map((c) => c.id === id ? { ...c, isHidden } : c) } : p
    );
  }, [qc, activeSheetId]);

  const handleDeleteCol = useCallback((id: number) => {
    setConfirm({
      title: "Brisanje kolone",
      description: "Ova akcija je trajna.",
      icon: <Trash size={18} className="text-red-600" />,
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteColumn(id);
        qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
          p ? { ...p, columns: p.columns.filter((c) => c.id !== id) } : p
        );
        showToast("Kolona obrisana.", true);
      },
    });
  }, [qc, activeSheetId, showToast]);

  const handleDeleteRow = useCallback((id: number) => {
    setConfirm({
      title: "Brisanje reda",
      description: "Biće obrisan red i sve vrednosti.",
      icon: <Trash size={18} className="text-red-600" />,
      danger: true,
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.deleteRow(id);
        qc.setQueryData<SheetFull>(qk.sheet(activeSheetId!), (p) =>
          p ? { ...p, rows: p.rows.filter((r) => r.id !== id) } : p
        );
      },
    });
  }, [qc, activeSheetId]);

  const handleEditCol = useCallback(async (
    colId: number,
    updates: { name: string; type: string; maxPoints: number | null; formula: string | null }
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
      p ? { ...p, columns: p.columns.map((c) => ({ ...c, isHidden: false })) } : p
    );
  }, [qc, sheet, activeSheetId]);

  const handleImportStudents = useCallback(async () => {
    if (!activeSheetId) return;
    try {
      const res = await scoreSheetService.importStudents(activeSheetId);
      showToast(res.data.added === 0 ? "Svi studenti su već u tabeli." : `Uvezeno ${res.data.added} studenata.`, res.data.added > 0);
      qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) });
    } catch {
      showToast("Greška pri uvozu studenata.", false);
    }
  }, [qc, activeSheetId, showToast]);

  const handleAddRow = useCallback(async () => {
    if (!activeSheetId) return;
    const res = await scoreSheetService.addRow(activeSheetId);
    qc.setQueryData<SheetFull>(qk.sheet(activeSheetId), (p) =>
      p ? { ...p, rows: [...p.rows, { ...res.data, computedCells: {} }] } : p
    );
  }, [qc, activeSheetId]);

  const handleExcelExport = useCallback(async () => {
    if (!sheet) return;
    setExportingExcel(true);
    try {
      const r = await fetch(`${EXCEL_API}/api/excel/score-sheet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName: sheet.name,
          subjectName: sheet.name,
          academicYear: sheet.academicYear,
          columns: sheet.columns.filter((c) => !c.isHidden).map((c) => ({ id: c.id, name: c.name, type: c.type, maxPoints: c.maxPoints, isHidden: c.isHidden })),
          rows: sheet.rows.map((r) => ({ studentName: r.studentName, indexNumber: r.indexNumber, computedCells: r.computedCells })),
        }),
      });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement("a"); a.href = url; a.download = `${sheet.name}_${sheet.academicYear}.xlsx`; a.click();
      URL.revokeObjectURL(url);
      showToast("Excel sa podacima kreiran", true);
    } catch {
      showToast("Proverite vezu sa Evident XLSX API servisom", false);
    } finally {
      setExportingExcel(false);
    }
  }, [sheet, showToast]);

  const handlePdfExport = useCallback(async () => {
    if (!sheet) return;
    setExportingPdf(true);
    try {
      await exportScoreSheetPdf({ ...sheet, rows: sheet.rows }, PDF_API);
      showToast("PDF sa podacima kreiran", true);
    } catch {
      showToast("Proverite vezu sa Evident PDF API servisom", false);
    } finally {
      setExportingPdf(false);
    }
  }, [sheet, showToast]);

  const handleDeleteSheet = useCallback((sheetId: number) => {
    setConfirm({
      title: "Obriši tabelu",
      description: "Biće obrisana cela tabela. Ova akcija je trajna.",
      onConfirm: async () => {
        setConfirm(null);
        await scoreSheetService.delete(sheetId);
        qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId!), (p) => p?.filter((x) => x.id !== sheetId));
        if (activeSheetId === sheetId) setActiveSheetId(sheets.find((x) => x.id !== sheetId)?.id ?? null);
      },
    });
  }, [qc, subjectId, activeSheetId, sheets]);

  const handleCreateSheet = useCallback(async (name: string, year: string) => {
    if (!subjectId) return;
    setShowNewSheet(false);
    const res = await scoreSheetService.create(subjectId, name, year);
    qc.setQueryData<SheetSummary[]>(qk.sheets(subjectId), (p) => [res.data, ...(p ?? [])]);
    setActiveSheetId(res.data.id);
  }, [qc, subjectId]);

  const [lastSheetsKey, setLastSheetsKey] = useState<number | null>(null);
  if (sheets.length > 0 && !activeSheetId && sheets[0].id !== lastSheetsKey) {
    setLastSheetsKey(sheets[0].id);
    setActiveSheetId(sheets[0].id);
  }

  return (
    <Layout wide>
      {toast && <Toast message={toast.message} ok={toast.ok} />}

      <SheetModalsRenderer
        showNewSheet={showNewSheet}
        onCloseNewSheet={() => setShowNewSheet(false)}
        onCreateSheet={handleCreateSheet}
        showAddCol={showAddCol}
        onCloseAddCol={() => setShowAddCol(false)}
        onAddColumn={handleAddColumn}
        editingCol={editingCol}
        onCloseEditCol={() => setEditingCol(null)}
        onSaveEditCol={handleEditCol}
        showTransfer={showTransfer}
        onCloseTransfer={() => setShowTransfer(false)}
        onTransferDone={() => activeSheetId && qc.invalidateQueries({ queryKey: qk.sheet(activeSheetId) })}
        confirm={confirm}
        onConfirmCancel={() => setConfirm(null)}
        sheet={sheet}
        sheets={sheets}
      />

      <div className="space-y-5">
        <PageHeader
          icon={<Table size={18} className="text-primary-600 mt-1" />}
          title="Tabele poena"
          subtitle="Tabelarni vizuelni editor za evidenciju i analizu poena"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {sheet && (
                <SheetActionBar
                  onExcelExport={handleExcelExport}
                  onPdfExport={handlePdfExport}
                  onTransfer={() => setShowTransfer(true)}
                  onHistory={() => setShowHistory(true)}
                  exportingExcel={exportingExcel}
                  exportingPdf={exportingPdf}
                />
              )}
              <SubjectSelector value={subjectId} onChange={handleSubjectChange} role="assistant" className="sm:w-100" />
            </div>
          }
        />

        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <Table size={40} className="mx-auto mb-3 opacity-30" />
            Odaberite predmet da vidite tabele poena
          </div>
        )}

        {subjectId && (
          <>
            <SheetList
              sheets={sheets}
              activeSheetId={activeSheetId}
              onSelectSheet={setActiveSheetId}
              onDeleteSheet={handleDeleteSheet}
              onNewSheet={() => setShowNewSheet(true)}
              loading={loadingSheets}
            />

            {loadingSheet && <SkeletonTable rows={7} cols={5} />}

            {!loadingSheet && sheet && (
              <SheetContent
                key={activeSheetId}
                sheet={sheet}
                visibleCols={visibleCols}
                savingCell={savingCell}
                layout={{
                  activeTab,
                  onTabChange: setActiveTab,
                  hiddenCount,
                }}
                columnActions={{
                  onRenameCol: handleRenameCol,
                  onDeleteCol: handleDeleteCol,
                  onToggleHide: handleToggleHide,
                  onEditCol: setEditingCol,
                  onUnhideAll: handleUnhideAll,
                  onAddCol: () => setShowAddCol(true),
                }}
                rowActions={{
                  onCellSave: handleCellSave,
                  onDeleteRow: handleDeleteRow,
                  onImportStudents: handleImportStudents,
                  onAddRow: handleAddRow,
                }}
                dragHandlers={{
                  dragOverColId,
                  onDragStart: setDragColId,
                  onDragOver: (e: React.DragEvent, id: number) => { e.preventDefault(); setDragOverColId(id); },
                  onDrop: handleColDrop,
                }}
              />
            )}

            {!loadingSheet && !sheet && !loadingSheets && sheets.length === 0 && (
              <div className="text-center text-gray-400 py-12 card">
                <Table size={36} className="mx-auto mb-3 opacity-30" />
                <p className="text-sm mb-3">Nema tabela za ovaj predmet</p>
                <Button variant="primary" onClick={() => setShowNewSheet(true)} icon={<Plus size={14} />}>Kreirajte prvu tabelu</Button>
              </div>
            )}
          </>
        )}
      </div>

      {showHistory && sheet && (
        <BaseModal icon={<History size={14} />} isOpen={showHistory} onClose={() => setShowHistory(false)} title="Istorija izmena">
          <VersionHistoryContent
            sheet={sheet}
            onRestore={handleRestoreVersion}
            onRequestClose={() => setShowHistory(false)}
          />
        </BaseModal>
      )}
    </Layout>
  );
}
