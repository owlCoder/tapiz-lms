import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { SheetContent } from "../../../scoresheet/components/sheet/SheetContent";
import { useSheetFilter } from "../../../scoresheet/hooks/useSheetFilter";
import { qk } from "../../../../shared/queryKeys";
import { useNamespace } from "../../../../i18n/useNamespace";
import { buildMockScoreSheet } from "../../models/mockScoreSheet";
import { buildMockScoreDistribution } from "../../models/mockScoreDistribution";

export function ScoreSheetDemo() {
  const { t } = useNamespace("productTour");
  const [sheet, setSheet] = useState(() => buildMockScoreSheet(t));
  const [dragOverColId, setDragOverColId] = useState<number | null>(null);
  const visibleCols = useMemo(() => sheet.columns.filter((col) => !col.isHidden), [sheet.columns]);
  const filter = useSheetFilter(sheet.rows, sheet.columns);
  const queryClient = useQueryClient();

  // The real StatsPanel (mounted by SheetContent's stats side panel, no
  // prop to swap it out) fetches distribution data over the network via
  // useScoreDistribution(sheet.id). Seeding the query cache up front with
  // the same query key means it resolves from cache instantly instead of
  // ever hitting the API for this demo sheet's fake id.
  useEffect(() => {
    queryClient.setQueryData(qk.scoreSheetDistribution(sheet.id, undefined), buildMockScoreDistribution(t));
  }, [queryClient, sheet.id, t]);

  return (
    <SheetContent
      sheet={sheet}
      visibleCols={visibleCols}
      filterCols={sheet.columns}
      savingCell={false}
      isLocked={false}
      deleteEnabled
      layout={{ hiddenCount: sheet.columns.length - visibleCols.length }}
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
        onRenameCol: (id, name) => setSheet((prev) => ({ ...prev, columns: prev.columns.map((col) => (col.id === id ? { ...col, name } : col)) })),
        onDeleteCol: (id) => setSheet((prev) => ({ ...prev, columns: prev.columns.filter((col) => col.id !== id) })),
        onToggleHide: (id, isHidden) => setSheet((prev) => ({ ...prev, columns: prev.columns.map((col) => (col.id === id ? { ...col, isHidden } : col)) })),
        onEditCol: () => {},
        onUnhideAll: () => setSheet((prev) => ({ ...prev, columns: prev.columns.map((col) => ({ ...col, isHidden: false })) })),
        onAddCol: () => setSheet((prev) => ({
          ...prev,
          columns: [...prev.columns, { id: Date.now(), name: t("demoLabels.sheetNewColumn"), type: "number", formula: null, position: prev.columns.length, maxPoints: 10, passThreshold: null, isHidden: false }],
        })),
      }}
      rowActions={{
        onCellSave: (rowId, colId, value) => setSheet((prev) => ({
          ...prev,
          rows: prev.rows.map((row) => (row.id === rowId ? { ...row, computedCells: { ...row.computedCells, [colId]: value } } : row)),
        })),
        onDeleteRow: (id) => setSheet((prev) => ({ ...prev, rows: prev.rows.filter((row) => row.id !== id) })),
        onRowInfoSave: (rowId, studentName, indexNumber) => setSheet((prev) => ({
          ...prev,
          rows: prev.rows.map((row) => (row.id === rowId ? { ...row, studentName, indexNumber } : row)),
        })),
      }}
      dragHandlers={{
        dragOverColId,
        onDragStart: () => {},
        onDragOver: (_e, colId) => setDragOverColId(colId),
        onDrop: () => setDragOverColId(null),
      }}
      onLockToggle={() => setSheet((prev) => ({ ...prev, isLocked: !prev.isLocked }))}
    />
  );
}
