// Sticky header row of the score sheet grid with sort and drag handles.
import { useTranslation } from "react-i18next";
import { Column } from "../../../../shared/models/Column";
import { ColHeader } from "../sheet/SheetColumnHeader";
import { SortIcon } from "./SortIcon";
import { columnLetter } from "./columnLetter";

interface SheetTableHeaderProps {
  visibleCols: Column[];
  dragOverColId: number | null;
  sortConfig: { colId: number | "studentName" | "indexNumber"; dir: "asc" | "desc" };
  onSort: (colId: number | "studentName" | "indexNumber") => void;
  onRenameCol: (id: number, name: string) => void;
  onDeleteCol: (id: number) => void;
  onToggleHide: (id: number, hidden: boolean) => void;
  onEditCol: (col: Column) => void;
  onDragStart: (id: number) => void;
  onDragOver: (e: React.DragEvent, id: number) => void;
  onDrop: (id: number) => void;
  deleteEnabled: boolean;
  selectedColId: number | null;
}

export function SheetTableHeader({
  visibleCols,
  dragOverColId,
  sortConfig,
  onSort,
  onRenameCol,
  onDeleteCol,
  onToggleHide,
  onEditCol,
  onDragStart,
  onDragOver,
  onDrop,
  deleteEnabled,
  selectedColId,
}: SheetTableHeaderProps) {
  const { t } = useTranslation("scoresheet");
  const handleStudentSort = () => onSort("studentName");
  const handleIndexSort = () => onSort("indexNumber");

  return (
    <thead className="sticky top-0 z-10">
      <tr className="sheet-letters" aria-hidden="true">
        <th className="sheet-row-head z-20" />
        <th className="scoresheet-frozen-student z-20">A</th>
        <th className="scoresheet-frozen-index z-20">B</th>
        {visibleCols.map((col, index) => (
          <th key={col.id} data-current={col.id === selectedColId ? "true" : undefined}>{columnLetter(index + 2)}</th>
        ))}
        {deleteEnabled && <th />}
      </tr>
      <tr>
        <th className="sheet-row-head z-20" aria-hidden="true">1</th>
        <th
          className="scoresheet-frozen-student z-20 cursor-pointer select-none px-2 py-1.5 text-left"
          onClick={handleStudentSort}
        >
          <div className="flex items-center gap-1">
            {t("workspace.student")}
            <SortIcon colId="studentName" sortConfig={sortConfig} />
          </div>
        </th>

        <th
          className="scoresheet-frozen-index z-20 cursor-pointer select-none whitespace-nowrap px-2 py-1.5 text-left"
          onClick={handleIndexSort}
        >
          <div className="flex items-center gap-1">
            {t("workspace.index")}
            <SortIcon colId="indexNumber" sortConfig={sortConfig} />
          </div>
        </th>

        {visibleCols.map(col => (
          <ColHeader
            key={col.id}
            col={col}
            onRename={onRenameCol}
            onDelete={onDeleteCol}
            onToggleHide={onToggleHide}
            onEdit={onEditCol}
            dragging={dragOverColId === col.id}
            onDragStart={() => onDragStart(col.id)}
            onDragOver={e => onDragOver(e, col.id)}
            onDrop={() => onDrop(col.id)}
            isSorted={sortConfig.colId === col.id}
            sortDir={sortConfig.colId === col.id ? sortConfig.dir : null}
            onSort={() => onSort(col.id)}
          />
        ))}

        {deleteEnabled && (
          <th className="select-none px-2 py-1.5 text-center whitespace-nowrap">
            {t("grid.deleteColHeader")}
          </th>
        )}
      </tr>
    </thead>
  );
}
