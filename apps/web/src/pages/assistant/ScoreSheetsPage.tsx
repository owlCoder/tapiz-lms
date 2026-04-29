// Assistant page for building and editing score sheets with columns, formulas, and versioning.
import React, { useState, useMemo } from "react";
import { Table, Plus, History } from "../../components/icons";
import Layout from "../../components/layout/UILayout";
import { SheetActionBar } from "../../components/scoresheet/sheet/SheetActionBar";
import { SheetContent } from "../../components/scoresheet/sheet/SheetContent";
import { SheetList } from "../../components/scoresheet/sheet/SheetList";
import { SheetModalsRenderer } from "../../components/scoresheet/sheet/SheetModalsRenderer";
import { PageHeader } from "../../components/shared/PageHeader";
import { Toast } from "../../components/ui/feedback/Toast";
import { applyFormulas } from "../../utils/scoreSheet";
import { useSheets, useSheet } from "../../hooks/useQueries";
import { useCellSaveQueue, useColumnDragDrop } from "../../hooks/useSpreadsheets";
import { useSheetActions } from "../../hooks/useSheetActions";
import { SheetFull } from "../../models/sheet/SheetFull";
import { Button } from "../../components/ui/forms/Button";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { VersionHistoryContent } from "../../components/scoresheet/VersionHistoryPanel";
import { BaseModal } from "../../components/ui/modals/BaseModal";

export default function ScoreSheetsPage() {
  const [subjectId, setSubjectId]       = useState<number | null>(null);
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [activeTab, setActiveTab]       = useState<"grid" | "stats">("grid");

  const { data: sheets = [], isLoading: loadingSheets } = useSheets(subjectId);
  const { data: rawSheet, isLoading: loadingSheet }     = useSheet(activeSheetId);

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

  const { savingCell, handleCellSave }                         = useCellSaveQueue(activeSheetId);
  const { dragOverColId, setDragColId, setDragOverColId, handleColDrop } = useColumnDragDrop(sheet, activeSheetId);

  const actions = useSheetActions(activeSheetId, subjectId, sheet, sheets, setActiveSheetId);

  const handleSubjectChange = (id: number | null) => {
    setSubjectId(id);
    setActiveSheetId(null);
    actions.setShowHistory(false);
  };

  // Auto-select first sheet
  const [lastSheetsKey, setLastSheetsKey] = useState<number | null>(null);
  if (sheets.length > 0 && !activeSheetId && sheets[0].id !== lastSheetsKey) {
    setLastSheetsKey(sheets[0].id);
    setActiveSheetId(sheets[0].id);
  }

  return (
    <Layout wide>
      {actions.toast && <Toast message={actions.toast.message} ok={actions.toast.ok} />}

      <SheetModalsRenderer
        showNewSheet={actions.showNewSheet}
        onCloseNewSheet={() => actions.setShowNewSheet(false)}
        onCreateSheet={actions.handleCreateSheet}
        showAddCol={actions.showAddCol}
        onCloseAddCol={() => actions.setShowAddCol(false)}
        onAddColumn={actions.handleAddColumn}
        editingCol={actions.editingCol}
        onCloseEditCol={() => actions.setEditingCol(null)}
        onSaveEditCol={actions.handleEditCol}
        showTransfer={actions.showTransfer}
        onCloseTransfer={() => actions.setShowTransfer(false)}
        onTransferDone={() => activeSheetId && actions.showToast("Prenos završen", true)}
        confirm={actions.confirm}
        onConfirmCancel={() => actions.setConfirm(null)}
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
                  onExcelExport={actions.handleExcelExport}
                  onPdfExport={actions.handlePdfExport}
                  onTransfer={() => actions.setShowTransfer(true)}
                  onHistory={() => actions.setShowHistory(true)}
                  exportingExcel={actions.exportingExcel}
                  exportingPdf={actions.exportingPdf}
                />
              )}
              <SubjectSelector value={subjectId} onChange={handleSubjectChange} role="assistant" className="sm:w-100" />
            </div>
          }
        />

        {subjectId && (
  <>
    {/* Sheet list / tabs skeleton */}
    {loadingSheets ? (
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit animate-pulse mb-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="px-4 py-1.5 rounded-lg w-24 h-8 bg-gray-200" />
        ))}
      </div>
    ) : (
      <SheetList
        sheets={sheets}
        activeSheetId={activeSheetId}
        onSelectSheet={setActiveSheetId}
        onDeleteSheet={actions.handleDeleteSheet}
        onNewSheet={() => actions.setShowNewSheet(true)}
        loading={loadingSheets}
      />
    )}

    {/* Sheet content skeleton (takes over when loadingSheet or no sheet but sheets exist) */}
    {(loadingSheet || (!sheet && sheets.length > 0)) ? (
      <div className="rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden animate-pulse">
        {/* Column headers */}
        <div className="flex border-b border-gray-100 bg-gray-50">
          <div className="w-12 h-10 border-r border-gray-100 bg-gray-100" /> {/* Row index column */}
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex-1 h-10 border-r border-gray-100 flex items-center px-3">
              <div className="h-3 bg-gray-200 rounded w-20" />
            </div>
          ))}
          <div className="w-16 h-10 flex items-center justify-center">
            <div className="w-5 h-5 bg-gray-200 rounded" />
          </div>
        </div>
        {/* Table rows */}
        <div className="divide-y divide-gray-100">
          {[1, 2, 3, 4, 5, 6, 7].map((rowIdx) => (
            <div key={rowIdx} className="flex border-b border-gray-100">
              <div className="w-12 py-2 px-2 border-r border-gray-100 bg-gray-50">
                <div className="h-3 bg-gray-200 rounded w-6 mx-auto" />
              </div>
              {[1, 2, 3, 4, 5].map((colIdx) => (
                <div key={colIdx} className="flex-1 py-2 px-3 border-r border-gray-100">
                  <div className="h-4 bg-gray-200 rounded w-12" />
                </div>
              ))}
              <div className="w-16 py-2 px-2 flex justify-center">
                <div className="w-6 h-6 bg-gray-200 rounded" />
              </div>
            </div>
          ))}
        </div>
        {/* Footer / pagination skeleton if any */}
        <div className="p-3 border-t border-gray-100 flex justify-between">
          <div className="h-7 bg-gray-200 rounded w-24" />
          <div className="h-3 bg-gray-200 rounded w-32" />
          <div className="h-7 bg-gray-200 rounded w-24" />
        </div>
      </div>
    ) : null}

    {/* Empty state when no sheets exist (already handled) */}
    {!loadingSheets && !loadingSheet && !sheet && sheets.length === 0 && (
      <div className="text-center text-gray-400 py-12 card">
        <Table size={36} className="mx-auto mb-3 opacity-30" />
        <p className="text-sm mb-3">Nema tabela za ovaj predmet</p>
        <Button variant="primary" onClick={() => actions.setShowNewSheet(true)} icon={<Plus size={14} />}>
          Kreirajte prvu tabelu
        </Button>
      </div>
    )}

    {/* Actual sheet content when loaded */}
    {!loadingSheet && sheet && (
      <SheetContent
        key={activeSheetId}
        sheet={sheet}
        visibleCols={visibleCols}
        savingCell={savingCell}
        layout={{ activeTab, onTabChange: setActiveTab, hiddenCount }}
        columnActions={{
          onRenameCol: actions.handleRenameCol,
          onDeleteCol: actions.handleDeleteCol,
          onToggleHide: actions.handleToggleHide,
          onEditCol: actions.setEditingCol,
          onUnhideAll: actions.handleUnhideAll,
          onAddCol: () => actions.setShowAddCol(true),
        }}
        rowActions={{
          onCellSave: handleCellSave,
          onDeleteRow: actions.handleDeleteRow,
          onImportStudents: actions.handleImportStudents,
          onAddRow: actions.handleAddRow,
        }}
        dragHandlers={{
          dragOverColId,
          onDragStart: setDragColId,
          onDragOver: (e: React.DragEvent, id: number) => { e.preventDefault(); setDragOverColId(id); },
          onDrop: handleColDrop,
        }}
      />
    )}
  </>
)}
        
      </div>

      {actions.showHistory && sheet && (
        <BaseModal xShown={true} icon={<History size={14} />} isOpen={actions.showHistory} onClose={() => actions.setShowHistory(false)} title="Istorija izmena" subtitle="Sačuvane istorije verzija tabele">
          <VersionHistoryContent
            sheet={sheet}
            onRestore={actions.handleRestoreVersion}
            onRequestClose={() => actions.setShowHistory(false)}
          />
        </BaseModal>
      )}
    </Layout>
  );
}
