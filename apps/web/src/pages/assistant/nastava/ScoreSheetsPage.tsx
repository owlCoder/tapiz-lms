// Assistant page for building and editing score sheets with columns, formulas, and versioning.
import React, { useState, useMemo, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Book, Table, Plus, History } from "@tapizlabs/ui";
import { SheetActionBar } from "../../../features/scoresheet";
import { BulkGradeImportDialog } from "../../../features/grades";
import { SheetContent } from "../../../features/scoresheet";
import { SheetList } from "../../../features/scoresheet";
import { SheetModalsRenderer } from "../../../features/scoresheet";
import { ImportStudentsConfirmPanel } from "../../../features/scoresheet";
import { CopyColumnsDialog } from "../../../features/scoresheet";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { applyFormulas } from "../../../utils/scoreSheet";
import { useSheets, useSheet } from "../../../features/scoresheet";
import { useCellSaveQueue, useColumnDragDrop, useSheetFilter, useRowInfoSave } from "../../../features/scoresheet";
import { useSheetActions } from "../../../features/scoresheet";
import { SheetFull } from "../../../shared/models/SheetFull";
import { Button } from "@tapizlabs/ui";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { SidePanel } from "@tapizlabs/ui";
import { SkeletonSheetTabs, SkeletonSheetContent } from "../../../shared/components/ui/skeleton/SheetSkeletons";
import { VersionHistoryContent } from "../../../features/scoresheet";
import { useQuery } from "@tanstack/react-query";
import { quizService } from "@tapizlabs/sdk/knowledge";
import { qk } from "../../../shared/queryKeys";

const SHEET_LIVE_REFETCH_MS = 120_000;

export default function ScoreSheetsPage() {
  const { t } = useTranslation("scoresheet");
  const { t: tCommon } = useTranslation("common");
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"grid" | "stats">("grid");
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [showImportStudentsConfirm, setShowImportStudentsConfirm] = useState(false);
  const [showCopyColumns, setShowCopyColumns] = useState(false);
  const [copyingColumns, setCopyingColumns] = useState(false);
  const [deleteEnabled, setDeleteEnabled] = useState(false);

  const { data: sheets = [], isLoading: loadingSheets } = useSheets(subjectId);

  // Lightweight quiz check: first page, limited to 20 items, stale after 2 min.
  // Used only to decide whether sheet should auto-refresh (open quiz = teacher is live).
  const { data: quizPage } = useQuery({
    queryKey: [...qk.quizzes(subjectId ?? 0), 1],
    queryFn: () => quizService.list(subjectId!, 1, 20).then(r => r.data),
    enabled: subjectId !== null,
    staleTime: 2 * 60 * 1000,
  });
  const hasOpenQuiz = useMemo(
    () => (quizPage?.data ?? []).some(q => q.status === "open"),
    [quizPage],
  );

  const { savingCell, handleCellSave } = useCellSaveQueue(activeSheetId);
  const { handleRowInfoSave } = useRowInfoSave(activeSheetId);

  // Auto-refresh the sheet when a quiz is live, but pause while the user is typing/saving
  // to avoid clobbering optimistic cell edits in progress.
  const sheetRefetchInterval = hasOpenQuiz && !savingCell ? SHEET_LIVE_REFETCH_MS : false;
  const { data: rawSheet, isLoading: loadingSheet } = useSheet(activeSheetId, { refetchIntervalMs: sheetRefetchInterval });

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
  const numberCols = useMemo(() => sheet?.columns.filter((c) => c.type === "number") ?? [], [sheet?.columns]);
  const filterCols = useMemo(() => sheet?.columns.filter((c) => c.type === "number" || c.type === "formula") ?? [], [sheet?.columns]);
  const {
    filterState,
    addCondition,
    removeCondition,
    updateCondition,
    setLogic,
    setActive,
    reset,
    matchingRows,
    matchCount,
  } = useSheetFilter(sheet?.rows ?? [], filterCols);

  const { dragOverColId, setDragColId, setDragOverColId, handleColDrop } = useColumnDragDrop(sheet, activeSheetId);

  const actions = useSheetActions(activeSheetId, subjectId, sheet, setActiveSheetId);

  const handleSubjectChange = (id: number | null) => {
    reset();
    setSubjectId(id);
    setActiveSheetId(null);
    actions.setShowHistory(false);
  };

  useEffect(() => {
    reset();
  }, [activeSheetId, reset]);

  // Auto-select first sheet
  const [lastSheetsKey, setLastSheetsKey] = useState<number | null>(null);
  if (sheets.length > 0 && !activeSheetId && sheets[0].id !== lastSheetsKey) {
    setLastSheetsKey(sheets[0].id);
    setActiveSheetId(sheets[0].id);
  }

  return (
    <>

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
            actions.showToast(t("page.transferDone"), true);
            // Refetch fresh data after transfer
            void actions.handleRefetchSheet();
          }
        }}
        confirm={actions.confirm}
        onConfirmCancel={() => actions.setConfirm(null)}
        confirmLabel={tCommon("common.delete")}
        cancelLabel={tCommon("common.cancel")}
        sheet={sheet}
        sheets={sheets}
        showExportDialog={actions.showExportDialog}
        exportingPdf={actions.exportingPdf}
        onExportConfirm={actions.handlePdfExportConfirm}
        onExportCancel={() => actions.setShowExportDialog(false)}
      />

      <div className="score-sheets-page space-y-5">
        <PageHeader
          icon={<Table size={18} />}
          title={t("page.title")}
          subtitle={t("page.subtitle")}
          aside={<SubjectSelector value={subjectId} onChange={handleSubjectChange} role="assistant" className="w-full" />}
        />

        {!subjectId && (
          <div className="relative min-h-72 overflow-hidden rounded-2xl border border-border/55 bg-ink-200/72 px-6 py-14 text-center shadow-[0_20px_55px_rgba(0,0,0,0.08)]">
            <div aria-hidden className="absolute -right-10 -top-10 size-36 rotate-12 rounded-3xl border-2 border-primary-300/7" />
            <div aria-hidden className="absolute -bottom-12 -left-12 size-32 rounded-full border-2 border-primary-300/6" />
            <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Book size={22} /></span>
            <h2 className="font-display text-lg font-bold text-txt-1">{t("page.title")}</h2>
            <p className="mx-auto mt-2 max-w-lg text-[13px] leading-relaxed text-txt-3">{t("page.info")}</p>
          </div>
        )}

        {subjectId && (
          <section className="space-y-3">
            {/* Sheet list / tabs skeleton */}
            {loadingSheets ? (
              <SkeletonSheetTabs />
            ) : (
              <SheetList
                sheets={sheets}
                activeSheetId={activeSheetId}
                onSelectSheet={setActiveSheetId}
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
              <div className="rounded-2xl border border-dashed border-border/70 bg-ink-100/42 px-6 py-14 text-center text-txt-3">
                <span className="mx-auto mb-4 grid size-13 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Table size={21} /></span>
                <p className="mb-4 font-display text-base font-bold text-txt-1">{t("page.empty")}</p>
                <Button variant="primary" onClick={() => actions.setShowNewSheet(true)} icon={<Plus size={14} />}>
                  {t("page.createFirst")}
                </Button>
              </div>
            )}

            {/* Actual sheet content when loaded */}
            {!loadingSheet && sheet && (
              <SheetContent
                key={activeSheetId}
                sheet={sheet}
                visibleCols={visibleCols}
                filterCols={filterCols}
                savingCell={savingCell}
                isLocked={sheet.isLocked}
                onLockToggle={() => actions.handleLockToggle(sheet.isLocked)}
                layout={{
                  activeTab,
                  onTabChange: setActiveTab,
                  hiddenCount,
                  actionBarSlot: (
                    <SheetActionBar
                      onExcelExport={actions.handleExcelExport}
                      onPdfExport={actions.handlePdfExport}
                      onBulkImport={() => setShowBulkImport(true)}
                      onCopyColumns={() => setShowCopyColumns(true)}
                      onTransfer={() => actions.setShowTransfer(true)}
                      onHistory={() => actions.setShowHistory(true)}
                      exportingExcel={actions.exportingExcel}
                      exportingPdf={actions.exportingPdf}
                      bulkImportDisabled={sheet.isLocked || numberCols.length === 0}
                      copyColumnsDisabled={sheet.isLocked}
                      deleteEnabled={deleteEnabled}
                      onToggleDeleteEnabled={() => setDeleteEnabled((v) => !v)}
                    />
                  ),
                }}
                filter={{
                  filterState,
                  matchCount,
                  matchingRows,
                  onAdd: addCondition,
                  onRemove: removeCondition,
                  onUpdate: updateCondition,
                  onSetLogic: setLogic,
                  onSetActive: setActive,
                  onReset: reset,
                }}
                columnActions={{
                  onRenameCol: actions.handleRenameCol,
                  onDeleteCol: actions.handleDeleteCol,
                  onToggleHide: actions.handleToggleHide,
                  onEditCol: actions.setEditingCol,
                  onUnhideAll: actions.handleUnhideAll,
                  onAddCol: () => actions.setShowAddCol(true),
                }}
                deleteEnabled={deleteEnabled}
                rowActions={{
                  onCellSave: handleCellSave,
                  onDeleteRow: actions.handleDeleteRow,
                  onRowInfoSave: handleRowInfoSave,
                  onImportStudents: () => setShowImportStudentsConfirm(true),
                }}
                dragHandlers={{
                  dragOverColId,
                  onDragStart: setDragColId,
                  onDragOver: (e: React.DragEvent, id: number) => { e.preventDefault(); setDragOverColId(id); },
                  onDrop: handleColDrop,
                }}
              />
            )}
          </section>
        )}

      </div>

      <ImportStudentsConfirmPanel
        isOpen={showImportStudentsConfirm}
        onClose={() => setShowImportStudentsConfirm(false)}
        onConfirm={() => {
          setShowImportStudentsConfirm(false);
          actions.handleImportStudents();
        }}
      />

      {sheet && (
        <CopyColumnsDialog
          isOpen={showCopyColumns}
          currentSheetId={sheet.id}
          copying={copyingColumns}
          onClose={() => setShowCopyColumns(false)}
          onConfirm={(sourceSheetId) => {
            setCopyingColumns(true);
            void actions.handleCopyColumns(sourceSheetId).then((ok: boolean) => {
              setCopyingColumns(false);
              if (ok) setShowCopyColumns(false);
            });
          }}
        />
      )}

      {sheet && (
        <BulkGradeImportDialog
          isOpen={showBulkImport}
          onClose={() => setShowBulkImport(false)}
          sheetId={sheet.id}
          columns={numberCols}
        />
      )}

      {sheet && (
        <SidePanel
          icon={<History size={18} className="text-primary-300" />}
          isOpen={actions.showHistory}
          onClose={() => actions.setShowHistory(false)}
          title={t("history.title")}
          subtitle={t("history.subtitle")}
          closeLabel={tCommon("common.cancel")}
        >
          <VersionHistoryContent
            sheet={sheet}
            currentSheet={sheet}
          />
        </SidePanel>
      )}
    </>
  );
}
