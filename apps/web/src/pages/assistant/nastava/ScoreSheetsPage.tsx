// Assistant page for building and editing score sheets with columns, formulas, and versioning.
import React, { useState, useMemo } from "react";
import { Table, Plus, History, Info } from "../../../shared/components/icons";
import Layout from "../../../shared/components/layout/UILayout";
import { SheetActionBar } from "../../../features/scoresheet/components/sheet/SheetActionBar";
import { SheetContent } from "../../../features/scoresheet/components/sheet/SheetContent";
import { SheetList } from "../../../features/scoresheet/components/sheet/SheetList";
import { SheetModalsRenderer } from "../../../features/scoresheet/components/sheet/SheetModalsRenderer";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { applyFormulas } from "../../../utils/scoreSheet";
import { useSheets, useSheet } from "../../../features/scoresheet/hooks/useSheetQueries";
import { useCellSaveQueue, useColumnDragDrop } from "../../../features/scoresheet/hooks/useSpreadsheets";
import { useSheetActions } from "../../../features/scoresheet/hooks/useSheetActions";
import { SheetFull } from "../../../shared/models/SheetFull";
import { Button } from "../../../shared/components/ui/forms/Button";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { BaseModal } from "../../../shared/components/ui/modals/BaseModal";
import { SkeletonSheetTabs, SkeletonSheetContent } from "../../../shared/components/ui/skeleton/SheetSkeletons";
import { VersionHistoryContent } from "../../../features/scoresheet/components/VersionHistoryPanel";

export default function ScoreSheetsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"grid" | "stats">("grid");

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
        onTransferDone={() => {
          if (activeSheetId) {
            actions.showToast("Prenos završen", true);
            // Refetch fresh data after transfer
            void actions.handleRefetchSheet();
          }
        }}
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
              <SubjectSelector value={subjectId} onChange={handleSubjectChange} role="assistant" className="sm:w-90" />
            </div>
          }
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Tabelarni editor za unos i pracenje poena studenata po predmetu. Dodajte kolone (numericke, tekstualne ili
            formule), unosite vrednosti u celije i pratite istoriju izmena po verzijama.
          </p>
        </div>

        {subjectId && (
          <>
            {/* Sheet list / tabs skeleton */}
            {loadingSheets ? (
              <SkeletonSheetTabs />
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
              <SkeletonSheetContent />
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
        <BaseModal xShown={true} icon={<History size={14} />} isOpen={actions.showHistory} onClose={() => actions.setShowHistory(false)} title="Istorija izmena" subtitle="Sačuvane istorije verzija tabele" size="lg">
          <VersionHistoryContent
            sheet={sheet}
            onRestore={actions.handleRestoreVersion}
            onRequestClose={() => actions.setShowHistory(false)}
            currentSheet={sheet}
          />
        </BaseModal>
      )}
    </Layout>
  );
}
