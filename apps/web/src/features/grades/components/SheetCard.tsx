// Card displaying a score sheet name, academic year, and a link to open it.
import { useTranslation } from "react-i18next";
import { useStudentSheetView } from "../../../features/scoresheet";
import { NumberIcon, TextIcon, FormulaIcon, Table } from "@tapizlabs/ui";
import { Skeleton } from "@tapizlabs/ui";
import { ScoreBar } from "./ScoreBar";
import { effectivePassThreshold } from "../../../utils/scoreSheet";

interface SheetCardProps {
  sheetId: number;
}

export function SheetCard({ sheetId }: SheetCardProps) {
  const { t } = useTranslation("subjects");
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
    <div className="card space-y-4 animate-fade-in-up">
      {}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{sheet.sheetName}</p>
          <p className="text-xs text-gray-400">{sheet.academicYear}</p>
        </div>
        {row ? (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 bg-primary-50 px-3 py-1 rounded-full">
            {t("grades.card.evidented")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-1 rounded-full">
            {t("grades.card.pending")}
          </span>
        )}
      </div>

      {}
      {!row && (
        <p className="text-sm text-gray-400 text-center py-4">
          {t("grades.card.notEntered")}
        </p>
      )}

      {}
      {row && columns.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {columns.map((col) => {
            const raw = row.computedCells[col.id] ?? "";
            const num = parseFloat(raw);
            const hasValue = raw !== "" && raw !== "0" || col.type === "text";
            const isNumeric = col.type !== "text" && !isNaN(num);

            const threshold = effectivePassThreshold(col);
            const passed = isNumeric && raw !== "" && threshold != null ? num >= threshold : null;
            const valueColor = !hasValue ? "text-gray-300"
              : passed === true ? "text-primary-700"
              : passed === false ? "text-red-600"
              : "text-gray-900";

            const ColIcon = col.type === "number" ? NumberIcon :
                col.type === "text" ? TextIcon :
                col.type === "formula" ? FormulaIcon : Table;

            return (
              <div key={col.id} className={`rounded-xl p-3 shadow-sm border transition-colors ${hasValue ? "bg-gray-50" : "bg-gray-100"}`}>
                <div className="flex items-center gap-2 mb-1">
                  <ColIcon size={14} className="text-gray-400" />
                  <p className="text-[11px] font-medium text-primary-500 truncate">{col.name}</p>
                </div>
                <p className={`text-xl font-bold ${valueColor}`}>
                  {isNumeric && raw !== "" && (
                    <>
                      {Number.isInteger(num) ? num : num.toFixed(2)}
                      {col.maxPoints && <span className="text-xs font-normal text-gray-600 ml-1">/ {col.maxPoints}</span>}
                    </>
                  )}
                  {!isNumeric && raw !== "" && raw}
                  {!isNumeric && raw === "" && "—"}
                </p>
                {passed !== null && (
                  <span className={`mt-1 inline-block text-[10px] font-semibold ${passed ? "text-primary-600" : "text-red-500"}`}>
                    {passed ? t("grades.card.passed") : t("grades.card.failed")}
                  </span>
                )}
                {threshold != null && (
                  <p className="mt-0.5 text-[10px] text-gray-400">
                    {t("grades.card.passReq", { threshold: Number.isInteger(threshold) ? threshold : threshold.toFixed(2) })}
                  </p>
                )}
                {isNumeric && col.maxPoints && raw !== "" && (
                  <ScoreBar value={num} max={col.maxPoints} passThreshold={threshold} />
                )}
              </div>
            );
          })}
        </div>
      )}

      {}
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
                  <span className="text-xs">{col.name}:</span>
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


