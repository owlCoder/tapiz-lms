// Mobile card list showing saved sheet versions with diff-select and vs-current support.
import { RotateCcw, Trash, Table } from "../../icons";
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
  onVsCurrent?: (v: SheetVersionSummary) => void;
  vsCurrentLoading?: number | null;
}

export function VersionMobileCards({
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
  if (versions.length === 0) {
    return (
      <div className="block md:hidden text-center text-gray-400 text-sm py-10">
        Nema verzija na ovoj stranici
      </div>
    );
  }

  return (
    <div className="block md:hidden space-y-2.5">
      {versions.map((v, idx) => {
        const isSelected = diffSelected.includes(v.id);
        const isDisabled = diffSelecting && diffSelected.length === 2 && !isSelected;
        const isVsCurrentLoading = vsCurrentLoading === v.id;

        return (
          <div
            key={v.id}
            onClick={diffSelecting && !isDisabled ? () => onDiffSelect(v.id) : undefined}
            className={[
              "p-4 rounded-xl border transition-all duration-150",
              diffSelecting ? "cursor-pointer select-none" : "",
              isSelected
                ? "bg-primary-50 border-primary-200"
                : idx % 2 === 0
                  ? "bg-white border-gray-100"
                  : "bg-gray-50 border-gray-100",
              isDisabled ? "opacity-40 pointer-events-none" : "",
            ].join(" ")}
          >
            <div className="flex items-start justify-between gap-3">
              {/* Left: checkbox + label */}
              <div className="flex items-center gap-2.5 min-w-0">
                {diffSelecting && (
                  <div
                    className={[
                      "w-4 h-4 rounded border-0 flex items-center justify-center transition-colors shrink-0",
                      isSelected ? "bg-primary-600 border-primary-600" : "border-gray-300 bg-white",
                    ].join(" ")}
                  >
                    {isSelected && (
                      <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <path d="M1 4l2 2 4-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-gray-800 text-sm truncate">{v.label}</p>
                  <p className="text-xs text-primary-600 mt-0.5">{formatDate(v.createdAt)}</p>
                  {v.createdByName && (
                    <p className="text-xs text-gray-400 mt-0.5">{v.createdByName}</p>
                  )}
                </div>
              </div>

              {/* Right: actions or selection badge */}
              {diffSelecting ? (
                isSelected && (
                  <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-600 text-white text-[9px] font-bold shrink-0 mt-0.5">
                    {diffSelected.indexOf(v.id) + 1}
                  </span>
                )
              ) : (
                <div className="flex items-center gap-1 shrink-0">
                  {onVsCurrent && (
                    <button
                      onClick={(e) => { e.stopPropagation(); onVsCurrent(v); }}
                      disabled={isVsCurrentLoading}
                      className="p-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-500 transition-colors disabled:opacity-50"
                      title="Uporedi sa trenutnom tabelom"
                    >
                      {isVsCurrentLoading
                        ? <span className="w-3.5 h-3.5 rounded-full border-2 border-amber-500 border-t-transparent animate-spin block" />
                        : <Table size={14} />}
                    </button>
                  )}
                  <button
                    onClick={() => onRestore(v)}
                    disabled={restoring === v.id}
                    className="p-2 rounded-lg bg-primary-50 hover:bg-primary-100 text-primary-600 transition-colors disabled:opacity-50"
                    title="Vrati"
                  >
                    {restoring === v.id
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-primary-700 border-t-transparent animate-spin block" />
                      : <RotateCcw size={14} />}
                  </button>
                  <button
                    onClick={() => onDelete(v)}
                    disabled={deleting === v.id}
                    className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-500 transition-colors disabled:opacity-50"
                    title="Obriši"
                  >
                    {deleting === v.id
                      ? <span className="w-3.5 h-3.5 rounded-full border-2 border-red-600 border-t-transparent animate-spin block" />
                      : <Trash size={14} />}
                  </button>
                </div>
              )}
            </div>

            {/* Diff selecting hint */}
            {diffSelecting && !isSelected && (
              <p className="text-[11px] text-gray-400 mt-2">Tapni za izbor</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
