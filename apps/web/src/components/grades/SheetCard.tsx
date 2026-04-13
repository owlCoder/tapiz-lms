import { useStudentSheetView } from "../../hooks/useQueries";
import { Check, NumberIcon, TextIcon, FormulaIcon, Table } from "../icons";
import { Skeleton } from "../ui/feedback/Skeleton";
import { ScoreBar } from "./ScoreBar";


interface SheetCardProps {
  sheetId: number;
}

export function SheetCard({ sheetId }: SheetCardProps) {
  const { data: sheet, isLoading } = useStudentSheetView(sheetId);

  if (isLoading) {
    return (
      <div className="card space-y-3">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-50 rounded-xl p-3 space-y-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-6 w-12" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!sheet) return null;

  const { row, columns } = sheet;

  return (
    <div className="card space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Sheet header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{sheet.sheetName}</p>
          <p className="text-xs text-gray-400">{sheet.academicYear}</p>
        </div>
        {row ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
            <Check size={11} /> Evidentirani poeni
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
            Čeka se unos
          </span>
        )}
      </div>

      {/* No row yet */}
      {!row && (
        <p className="text-sm text-gray-400 text-center py-4">
          Asistent još nije uneo vaše poene u ovu tabelu.
        </p>
      )}

      {/* Score grid */}
      {row && columns.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {columns.map((col) => {
            const raw = row.computedCells[col.id] ?? "";
            const num = parseFloat(raw);
            const hasValue = raw !== "" && raw !== "0" || col.type === "text";
            const isNumeric = col.type !== "text" && !isNaN(num);

            // Choose icon based on column type
            const ColIcon = col.type === "number" ? NumberIcon :
                col.type === "text" ? TextIcon :
                col.type === "formula" ? FormulaIcon : Table;

            return (
              <div key={col.id} className={`rounded-xl p-3 border transition-colors ${hasValue ? "bg-white border-gray-200" : "bg-gray-50 border-gray-100"}`}>
                <div className="flex items-center gap-2 mb-1">
                  <ColIcon size={14} className="text-gray-400" />
                  <p className="text-[11px] font-medium text-gray-500 truncate">{col.name}</p>
                </div>
                <p className={`text-xl font-bold ${hasValue ? "text-gray-900" : "text-gray-300"}`}>
                  {isNumeric && raw !== "" && (
                    <>
                      {Number.isInteger(num) ? num : num.toFixed(2)}
                      {col.maxPoints && <span className="text-xs font-normal text-gray-400 ml-1">/ {col.maxPoints}</span>}
                    </>
                  )}
                  {!isNumeric && raw !== "" && raw}
                  {!isNumeric && raw === "" && "—"}
                </p>
                {isNumeric && col.maxPoints && raw !== "" && (
                  <ScoreBar value={num} max={col.maxPoints} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Totals summary — show if any formula column exists */}
      {row && columns.some((c) => c.type === "formula") && (
        <div className="border-t border-gray-100 pt-3 flex flex-wrap gap-3">
          {columns
            .filter((c) => c.type === "formula")
            .map((col) => {
              const raw = row.computedCells[col.id] ?? "";
              const num = parseFloat(raw);
              let displayValue = raw === "" ? "—" : raw;
              if (!isNaN(num) && raw !== "") {
                displayValue = Number.isInteger(num) ? num.toString() : num.toFixed(2);
              }
              return (
                <div key={col.id} className="flex items-center gap-2">
                  <span className="text-xs text-gray-500">{col.name}:</span>
                  <span className="text-sm font-bold text-primary-700">
                    {displayValue}
                    {col.maxPoints && !isNaN(num) && (
                      <span className="text-xs font-normal text-gray-400 ml-0.5">/ {col.maxPoints}</span>
                    )}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}