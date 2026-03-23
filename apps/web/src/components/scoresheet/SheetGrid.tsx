import { ColHeader } from "./ColHeader";
import { Cell } from "./Cell";
import { Spinner } from "../ui/Spinner";
import * as Icon from "../icons";
import type { SheetFull, SheetColumn } from "../../services/scoreSheetService";

interface Props {
  sheet: SheetFull;
  visibleCols: SheetColumn[];
  hiddenCount: number;
  savingCell: boolean;
  dragOverColId: number | null;
  onCellSave: (rowId: number, colId: number, v: string) => void;
  onRenameCol: (id: number, name: string) => void;
  onDeleteCol: (id: number) => void;
  onToggleHide: (id: number, v: boolean) => void;
  onEditCol: (col: SheetColumn) => void;
  onDragStart: (id: number) => void;
  onDragOver: (e: React.DragEvent, id: number) => void;
  onDrop: (id: number) => void;
  onDeleteRow: (id: number) => void;
  onUnhideAll: () => void;
  onImportStudents: () => void;
  onAddRow: () => void;
  onAddCol: () => void;
}

export function SheetGrid({
  sheet, visibleCols, hiddenCount, savingCell,
  dragOverColId,
  onCellSave, onRenameCol, onDeleteCol, onToggleHide, onEditCol,
  onDragStart, onDragOver, onDrop, onDeleteRow,
  onUnhideAll, onImportStudents, onAddRow, onAddCol,
}: Props) {
  const { Spinner } = require("../ui/Spinner");

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap justify-end">
        {savingCell && <span className="text-xs text-gray-400 flex items-center gap-1"><Spinner size={12} />Čuvanje...</span>}
        {hiddenCount > 0 && (
          <button onClick={onUnhideAll} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg border border-amber-200 transition-all">
            <Icon.Eye size={12} />Prikaži sve ({hiddenCount})
          </button>
        )}
        <button onClick={onImportStudents} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 transition-all">
          <Icon.UserPlus size={12} />Uvezi studente
        </button>
        <button onClick={onAddRow} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-all">
          <Icon.Plus size={12} />Red
        </button>
        <button onClick={onAddCol} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 rounded-lg border border-primary-200 transition-all">
          <Icon.Plus size={12} />Kolona
        </button>
      </div>

      <div className="card p-0 overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
        {sheet.rows.length === 0 && sheet.columns.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            <Icon.Table size={36} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm mb-1">Prazna tabela</p>
            <p className="text-xs">Dodaj kolone i studente da počneš</p>
          </div>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-sm border-collapse" style={{ minWidth: Math.max(600, 200 + visibleCols.length * 140) }}>
              <thead>
                <tr>
                  <th className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">#</th>
                  <th className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider" style={{ minWidth: 160 }}>Student</th>
                  <th className="border-b border-r border-gray-200 bg-gray-50 px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider" style={{ minWidth: 100 }}>Indeks</th>
                  {visibleCols.map(col => (
                    <ColHeader key={col.id} col={col}
                      onRename={onRenameCol} onDelete={onDeleteCol}
                      onToggleHide={onToggleHide} onEdit={onEditCol}
                      dragging={dragOverColId === col.id}
                      onDragStart={() => onDragStart(col.id)}
                      onDragOver={e => onDragOver(e, col.id)}
                      onDrop={() => onDrop(col.id)}
                    />
                  ))}
                  <th className="border-b border-gray-200 bg-gray-50 w-8" />
                </tr>
              </thead>
              <tbody>
                {sheet.rows.map((row, ri) => (
                  <tr key={row.id} className="group hover:bg-gray-50/60 transition-colors" style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${ri * 15}ms` }}>
                    <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-gray-400">{ri + 1}</td>
                    <td className="border-b border-r border-gray-100 px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        {row.transferredFromYear && <span title={`Poeni preneti iz ${row.transferredFromYear}`} className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />}
                        <span className="text-xs font-medium text-gray-800 truncate">{row.studentName || <span className="text-gray-300 italic">—</span>}</span>
                      </div>
                    </td>
                    <td className="border-b border-r border-gray-100 px-3 py-2 text-xs text-gray-500 font-mono">{row.indexNumber || <span className="text-gray-300">—</span>}</td>
                    {visibleCols.map(col => (
                      <Cell key={col.id} rowId={row.id} colId={col.id} value={row.computedCells[col.id] ?? ""} isFormula={col.type === "formula"} isText={col.type === "text"} onSave={onCellSave} />
                    ))}
                    <td className="border-b border-gray-100 px-2 py-2">
                      <button onClick={() => onDeleteRow(row.id)} className="opacity-0 group-hover:opacity-100 w-5 h-5 flex items-center justify-center rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-all">
                        <Icon.X size={11} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 py-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
          <span>{sheet.rows.length} redova · {visibleCols.length} kolona{hiddenCount > 0 ? ` (${hiddenCount} skriveno)` : ""}</span>
          <span>Dupli klik na ćeliju da izmeniš</span>
        </div>
      </div>
    </>
  );
}
