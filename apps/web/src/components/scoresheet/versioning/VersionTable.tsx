// Desktop table showing saved sheet versions with diff-select and vs-current support.
import React from "react";
import { RotateCcw, Trash, Table } from "../../icons";
import { Button } from "../../ui/forms/Button";
import type { SheetVersionSummary } from "../../../models/sheet/SheetVersion";

interface Props {
  versions: SheetVersionSummary[];
  restoring: number | null;
  deleting: number | null;
  onRestore: (v: SheetVersionSummary) => void;
  onDelete: (v: SheetVersionSummary) => void;
  formatDate: (iso: string) => string;
  diffSelecting: boolean;
  diffSelected: number[];
  onDiffSelect: (id: number) => void;
  /** If provided, shows a "vs Trenutna" quick-compare button per row */
  onVsCurrent?: (v: SheetVersionSummary) => void;
  vsCurrentLoading?: number | null;
}

export function VersionTable({
  versions,
  restoring,
  deleting,
  onRestore,
  onDelete,
  formatDate,
  diffSelecting,
  diffSelected,
  onDiffSelect,
  onVsCurrent,
  vsCurrentLoading,
}: Props) {
  return (
    <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-100">
      <table className="w-full text-sm min-w-full">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-100">
            {diffSelecting && <th className="w-8 px-4 py-3" />}
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Naziv</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Autor</th>
            <th className="text-left px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Kreirano</th>
            <th className="text-right px-4 py-3 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Akcije</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {versions.map((v, idx) => {
            const isSelected = diffSelected.includes(v.id);
            const isDisabled = diffSelecting && diffSelected.length === 2 && !isSelected;
            const isVsCurrentLoading = vsCurrentLoading === v.id;

            return (
              <tr
                key={v.id}
                className={[
                  "transition-colors duration-100",
                  diffSelecting ? "cursor-pointer select-none" : "",
                  isSelected
                    ? "bg-primary-50 "
                    : idx % 2 === 0 ? "bg-white" : "bg-gray-50/60",
                  isDisabled ? "opacity-40 pointer-events-none" : "hover:bg-primary-50/40",
                ].join(" ")}
                onClick={diffSelecting && !isDisabled ? () => onDiffSelect(v.id) : undefined}
              >
                {diffSelecting && (
                  <td className="px-4 py-3">
                    <div
                      className={[
                        "w-4 h-4 rounded border-2 flex items-center justify-center transition-colors shrink-0",
                        isSelected ? "bg-primary-600 border-primary-600" : "border-gray-300 bg-white",
                      ].join(" ")}
                    >
                      {isSelected && (
                        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                          <path d="M1 4l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                  </td>
                )}
                <td className="px-4 py-3 font-medium text-gray-800 wrap-break-word max-w-50">
                  <div className="flex items-center gap-2">
                    {isSelected && (
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-primary-600 text-white text-[9px] font-bold shrink-0 border-0">
                        {diffSelected.indexOf(v.id) + 1}
                      </span>
                    )}
                    {v.label}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-gray-500">
                  {v.createdByName ?? <span className="text-gray-300">—</span>}
                </td>
                <td className="px-4 py-3 text-primary-600 text-xs whitespace-nowrap">
                  {formatDate(v.createdAt)}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  {!diffSelecting ? (
                    <div className="flex items-center justify-end gap-1">
                      {onVsCurrent && (
                        <Button
                          variant="outline-secondary"
                          onClick={(e: React.MouseEvent) => { e.stopPropagation(); onVsCurrent(v); }}
                          disabled={isVsCurrentLoading}
                          className="gap-1! text-xs! px-2! py-1.5! border-0! text-amber-600! hover:bg-amber-50!"
                          title="Uporedi sa trenutnom tabelom"
                        >
                          {isVsCurrentLoading
                            ? <span className="w-3 h-3 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
                            : <Table size={12} />}
                        </Button>
                      )}
                      <Button
                        variant="outline-secondary"
                        onClick={() => onRestore(v)}
                        disabled={restoring === v.id}
                        className="gap-1! text-xs! px-2.5! py-1.5! border-0!"
                        title="Vrati"
                      >
                        {restoring === v.id
                          ? <span className="w-3 h-3 rounded-full border-2 border-primary-700 border-t-transparent animate-spin" />
                          : <RotateCcw size={13} />}
                      </Button>
                      <Button
                        variant="outline-danger"
                        onClick={() => onDelete(v)}
                        disabled={deleting === v.id}
                        className="gap-1! text-xs! px-2.5! py-1.5! border-0!"
                        title="Brisanje"
                      >
                        {deleting === v.id
                          ? <span className="w-3 h-3 rounded-full border-2 border-red-600 border-t-transparent animate-spin" />
                          : <Trash size={13} />}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-gray-400 pr-1">
                      {isSelected ? "Izabrano" : "Klik za izbor"}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
          {versions.length === 0 && (
            <tr>
              <td
                colSpan={diffSelecting ? 5 : 4}
                className="text-center text-gray-400 text-sm py-10"
              >
                Nema verzija na ovoj stranici
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
