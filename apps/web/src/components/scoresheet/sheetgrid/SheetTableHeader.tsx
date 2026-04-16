
import { Column } from "../../../models/sheet/Column";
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
}: SheetTableHeaderProps) {
  const handleStudentSort = () => onSort("studentName");
  const handleIndexSort = () => onSort("indexNumber");

  return (
    <thead className="sticky top-0 z-10">
      <tr>
        {/* Student column */}
        <th
          className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer select-none"
          style={{ minWidth: 160 }}
          onClick={handleStudentSort}
        >
          <div className="flex items-center gap-1">
            Student
            <SortIcon colId="studentName" sortConfig={sortConfig} />
          </div>
        </th>

        {/* Index column */}
        <th
          className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider cursor-pointer select-none"
          style={{ minWidth: 100 }}
          onClick={handleIndexSort}
        >
          <div className="flex items-center gap-1">
            Indeks
            <SortIcon colId="indexNumber" sortConfig={sortConfig} />
          </div>
        </th>

        {/* Dynamic columns */}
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

        {/* Actions column */}
        <th className="select-none border-b text-center border-r border-gray-200 bg-gray-50 px-0 py-0 font-medium text-gray-700 text-xs whitespace-nowrap transition-all">
           <span className={`text-[10px]  font-bold px-1 py-0.5 rounded shrink-0 bg-red-50 text-red-600`}>
            DEL
        </span>
          </th>
      </tr>
    </thead>
  );
}