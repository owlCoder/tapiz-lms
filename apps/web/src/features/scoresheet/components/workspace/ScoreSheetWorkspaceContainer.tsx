import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Book, Button, EmptyState, History, Plus, SidePanel, Table } from "@tapizlabs/ui";
import { quizService } from "@tapizlabs/sdk/knowledge";
import { BulkGradeImportDialog } from "../../../grades/components/BulkGradeImportDialog";
import { useNamespace } from "../../../../i18n/useNamespace";
import { qk } from "../../../../shared/queryKeys";
import type { SheetFull } from "../../../../shared/models/SheetFull";
import { applyFormulas } from "../../../../utils/scoreSheet";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { SheetContent } from "../sheet/SheetContent";
import { SheetModalsRenderer } from "../sheet/SheetModalsRenderer";
import { ImportStudentsConfirmPanel } from "../sheet/ImportStudentsConfirmPanel";
import { CopyColumnsDialog } from "../modals/CopyColumnsDialog";
import { VersionHistoryContent } from "../VersionHistoryPanel";
import { useSheets, useSheet } from "../../hooks/useSheetQueries";
import { useCellSaveQueue, useColumnDragDrop, useRowInfoSave } from "../../hooks/useSpreadsheets";
import { useSheetFilter } from "../../hooks/useSheetFilter";
import { useSheetActions } from "../../hooks/useSheetActions";
import { useScoreSheetWorkspaceFullscreen } from "../../hooks/useScoreSheetWorkspaceFullscreen";
import { useExportIntegrationAvailability } from "../../../status";

const SHEET_LIVE_REFETCH_MS = 120_000;

interface ScoreSheetWorkspaceContainerProps {
  subjectId: number;
}

export function ScoreSheetWorkspaceContainer({ subjectId }: ScoreSheetWorkspaceContainerProps) {
  const { t } = useNamespace("scoresheet");
  const { t: tCommon } = useNamespace("common");
  const [activeSheetId, setActiveSheetId] = useState<number | null>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [showImportStudentsConfirm, setShowImportStudentsConfirm] = useState(false);
  const [showCopyColumns, setShowCopyColumns] = useState(false);
  const [copyingColumns, setCopyingColumns] = useState(false);
  const [deleteEnabled, setDeleteEnabled] = useState(false);
  const { data: sheets = [], isLoading: loadingSheets } = useSheets(subjectId);

  const { data: quizPage } = useQuery({
    queryKey: [...qk.quizzes(subjectId), 1],
    queryFn: () => quizService.list(subjectId, 1, 20).then((response) => response.data),
    staleTime: 2 * 60 * 1000,
  });
  const hasOpenQuiz = useMemo(
    () => (quizPage?.data ?? []).some((quiz) => quiz.status === "open"),
    [quizPage],
  );

  const {
    savingCell,
    saveState,
    handleCellSave,
    canUndo,
    canRedo,
    undo,
    redo,
    flushSaves,
  } = useCellSaveQueue(activeSheetId);
  const { handleRowInfoSave } = useRowInfoSave(activeSheetId);
  const sheetRefetchInterval = hasOpenQuiz && !savingCell ? SHEET_LIVE_REFETCH_MS : false;
  const {
    data: rawSheet,
    isLoading: loadingSheet,
    isPlaceholderData: sheetTransitioning,
  } = useSheet(activeSheetId, { refetchIntervalMs: sheetRefetchInterval });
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

  const visibleCols = useMemo(() => sheet?.columns.filter((column) => !column.isHidden) ?? [], [sheet?.columns]);
  const hiddenCount = useMemo(() => (sheet?.columns.length ?? 0) - visibleCols.length, [sheet?.columns, visibleCols.length]);
  const numberCols = useMemo(() => sheet?.columns.filter((column) => column.type === "number") ?? [], [sheet?.columns]);
  const filterCols = useMemo(
    () => sheet?.columns.filter((column) => column.type === "number" || column.type === "formula") ?? [],
    [sheet?.columns],
  );
  const filter = useSheetFilter(sheet?.rows ?? [], filterCols);
  const drag = useColumnDragDrop(sheet, activeSheetId);
  const actions = useSheetActions(activeSheetId, subjectId, sheet, setActiveSheetId);
  const fullscreen = useScoreSheetWorkspaceFullscreen();
  const exportAvailability = useExportIntegrationAvailability();
  const { setShowHistory } = actions;
  const { reset: resetFilter } = filter;

  useEffect(() => {
    setActiveSheetId(null); // eslint-disable-line react-hooks/set-state-in-effect
    setShowHistory(false);
  }, [subjectId, setShowHistory]);

  useEffect(() => {
    setActiveSheetId((current) => { // eslint-disable-line react-hooks/set-state-in-effect
      if (current !== null && sheets.some((candidate) => candidate.id === current)) return current;
      return sheets[0]?.id ?? null;
    });
  }, [sheets]);

  useEffect(() => {
    resetFilter();
    setShowHistory(false);
    setDeleteEnabled(false); // eslint-disable-line react-hooks/set-state-in-effect
  }, [activeSheetId, resetFilter, setShowHistory]);

  const sheetDataLoading = loadingSheets || loadingSheet || (!sheet && sheets.length > 0);
  const activeSheetSummary = sheets.find((candidate) => candidate.id === activeSheetId);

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
          if (!activeSheetId) return;
          actions.showToast(t("page.transferDone"), true);
          void actions.handleRefetchSheet();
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

      {sheetDataLoading ? (
        <PageLoadingState />
      ) : !sheet && sheets.length === 0 ? (
        <EmptyState
          glyph="grades"
          size="large"
          icon={<Table size={24} />}
          title={t("page.empty")}
          description={t("page.emptyDesc")}
          action={(
            <Button variant="primary" onClick={() => actions.setShowNewSheet(true)} icon={<Plus size={14} />}>
              {t("page.createFirst")}
            </Button>
          )}
        />
      ) : sheet ? (
        <SheetContent
          key={activeSheetId}
          sheet={sheet}
          visibleCols={visibleCols}
          filterCols={filterCols}
          isLocked={sheet.isLocked}
          onLockToggle={() => actions.handleLockToggle(sheet.isLocked)}
          layout={{
            hiddenCount,
            sheets,
            activeSheetId,
            activeSheetSummary,
            contentLoading: sheetTransitioning,
            saveState,
            canUndo,
            canRedo,
            onUndo: undo,
            onRedo: redo,
            onSave: () => { void flushSaves(); },
            isFullscreen: fullscreen.isActive,
            nativeFullscreenSupported: fullscreen.isNativeSupported,
            fullscreenTransitionClassName: fullscreen.transitionClassName,
            onToggleFullscreen: fullscreen.toggle,
            onSelectSheet: setActiveSheetId,
            onNewSheet: () => actions.setShowNewSheet(true),
            onRenameSheet: actions.handleRenameSheet,
            actionBar: {
              onExcelExport: actions.handleExcelExport,
              onPdfExport: actions.handlePdfExport,
              onBulkImport: () => setShowBulkImport(true),
              onImportStudents: () => setShowImportStudentsConfirm(true),
              onCopyColumns: () => setShowCopyColumns(true),
              onTransfer: () => actions.setShowTransfer(true),
              onHistory: () => actions.setShowHistory(true),
              exportingExcel: actions.exportingExcel,
              exportingPdf: actions.exportingPdf,
              excelAvailable: exportAvailability.excelAvailable,
              pdfAvailable: exportAvailability.pdfAvailable,
              bulkImportDisabled: sheet.isLocked || numberCols.length === 0,
              importStudentsDisabled: sheet.isLocked,
              copyColumnsDisabled: sheet.isLocked,
              deleteEnabled,
              onToggleDeleteEnabled: () => setDeleteEnabled((enabled) => !enabled),
            },
          }}
          filter={{
            filterState: filter.filterState,
            matchCount: filter.matchCount,
            matchingRows: filter.matchingRows,
            onAdd: filter.addCondition,
            onRemove: filter.removeCondition,
            onUpdate: filter.updateCondition,
            onSetLogic: filter.setLogic,
            onSetActive: filter.setActive,
            onReset: filter.reset,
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
          }}
          dragHandlers={{
            dragOverColId: drag.dragOverColId,
            onDragStart: drag.setDragColId,
            onDragOver: (event, id) => { event.preventDefault(); drag.setDragOverColId(id); },
            onDrop: drag.handleColDrop,
          }}
        />
      ) : (
        <EmptyState glyph="knowledge" icon={<Book size={24} />} title={t("page.selectSheet")} description={t("page.info")} />
      )}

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
            void actions.handleCopyColumns(sourceSheetId).then((ok) => {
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
          icon={<History size={18} className="text-txt-3" />}
          isOpen={actions.showHistory}
          onClose={() => actions.setShowHistory(false)}
          title={t("history.title")}
          subtitle={t("history.subtitle")}
          closeLabel={tCommon("common.cancel")}
        >
          <VersionHistoryContent sheet={sheet} currentSheet={sheet} />
        </SidePanel>
      )}
    </>
  );
}
