// Sticky header row of the score sheet grid with sort and drag handles.
import { useTranslation } from "react-i18next";
import { Column } from "../../../../shared/models/Column";
import { ColHeader } from "../sheet/SheetColumnHeader";
import { SortIcon } from "./SortIcon";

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
}: SheetTableHeaderProps) {
  const { t } = useTranslation("scoresheet");
  const handleStudentSort = () => onSort("studentName");
  const handleIndexSort = () => onSort("indexNumber");

  return (
    <thead className="sticky top-0 z-10">
      <tr>
        {}
        <th
          className="border-b border-r border-border/55 bg-ink-100/80 px-3 py-2.5 text-left text-xs font-medium text-txt-2 cursor-pointer select-none backdrop-blur-sm"
          style={{ minWidth: 160 }}
          onClick={handleStudentSort}
        >
          <div className="flex items-center gap-1">
            Student
            <SortIcon colId="studentName" sortConfig={sortConfig} />
          </div>
        </th>

        {}
        <th
          className="border-b border-r border-border/55 bg-ink-100/80 px-3 py-2.5 text-left text-xs font-medium text-txt-2 cursor-pointer select-none whitespace-nowrap backdrop-blur-sm"
          style={{ minWidth: 120 }}
          onClick={handleIndexSort}
        >
          <div className="flex items-center gap-1">
            Indeks
            <SortIcon colId="indexNumber" sortConfig={sortConfig} />
          </div>
        </th>

        {}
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
            deleteEnabled={deleteEnabled}
          />
        ))}

        {deleteEnabled && (
          <th className="select-none border-b border-r border-border/55 bg-ink-100/80 px-3 py-2.5 text-center text-xs font-medium text-txt-2 whitespace-nowrap backdrop-blur-sm">
            {t("grid.deleteColHeader")}
          </th>
        )}
      </tr>
    </thead>
  );
}
