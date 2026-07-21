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
      <div className="space-y-3 rounded-2xl border border-border/55 bg-ink-200/75 p-4">
        <Skeleton className="h-4 w-48" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-ink-100 rounded-xl p-3 space-y-2">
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
    <article className="space-y-4 rounded-2xl border border-border/55 bg-ink-200/75 p-4 shadow-sm animate-fade-in-up sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/9 text-primary-300">
            <Table size={17} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold text-txt-1">{sheet.sheetName}</p>
            <p className="mt-0.5 text-xs text-txt-3">{sheet.academicYear}</p>
          </div>
        </div>
        {row ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary-300/15 bg-primary-300/8 px-3 py-1 text-xs font-medium text-primary-300">
            {t("grades.card.evidented")}
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border/55 bg-ink-100/60 px-3 py-1 text-xs font-medium text-txt-3">
            {t("grades.card.pending")}
          </span>
        )}
      </div>

      {!row && (
        <p className="rounded-2xl border border-dashed border-border/65 bg-ink-100/30 py-8 text-center text-sm text-txt-3">
          {t("grades.card.notEntered")}
        </p>
      )}

      {row && columns.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {columns.map((col) => {
            const raw = row.computedCells[col.id] ?? "";
            const num = parseFloat(raw);
            const hasValue = (raw !== "" && raw !== "0") || col.type === "text";
            const isNumeric = col.type !== "text" && !isNaN(num);

            const threshold = effectivePassThreshold(col);
            const passed = isNumeric && raw !== "" && threshold != null ? num >= threshold : null;
            const valueColor = !hasValue ? "text-txt-3"
              : passed === true ? "text-primary-300"
              : passed === false ? "text-warn"
              : "text-txt-1";

            const ColIcon = col.type === "number" ? NumberIcon :
                col.type === "text" ? TextIcon :
                col.type === "formula" ? FormulaIcon : Table;

            return (
              <div key={col.id} className={`min-h-25 rounded-2xl border border-border/50 p-3.5 transition-colors ${hasValue ? "bg-ink-100/65" : "bg-ink-300/20"}`}>
                <div className="mb-2 flex items-center gap-2">
                  <ColIcon size={14} className="text-primary-300" />
                  <p className="truncate text-xs font-medium text-txt-3">{col.name}</p>
                </div>
                <p className={`text-xl font-bold ${valueColor}`}>
                  {isNumeric && raw !== "" && (
                    <>
                      {Number.isInteger(num) ? num : num.toFixed(2)}
                      {col.maxPoints && <span className="text-xs font-normal text-txt-2 ml-1">/ {col.maxPoints}</span>}
                    </>
                  )}
                  {!isNumeric && raw !== "" && raw}
                  {!isNumeric && raw === "" && "-"}
                </p>
                {passed !== null && (
                  <span className={`mt-1 inline-block text-[10px] font-semibold ${passed ? "text-primary-300" : "text-warn"}`}>
                    {passed ? t("grades.card.passed") : t("grades.card.failed")}
                  </span>
                )}
                {threshold != null && (
                  <p className="mt-0.5 text-[10px] text-txt-3">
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

      {row && columns.some((c) => c.type === "formula") && (
        <div className="flex flex-wrap gap-3 border-t border-border/45 pt-3">
          {columns
            .filter((c) => c.type === "formula")
            .map((col) => {
              const raw = row.computedCells[col.id] ?? "";
              const num = parseFloat(raw);
              let displayValue = raw === "" ? "-" : raw;
              if (!isNaN(num) && raw !== "") {
                displayValue = Number.isInteger(num) ? num.toString() : num.toFixed(2);
              }
              return (
                <div key={col.id} className="flex items-center gap-2">
                  <span className="text-xs">{col.name}:</span>
                  <span className="text-sm font-bold text-primary-300">
                    {displayValue}
                    {col.maxPoints && !isNaN(num) && (
                      <span className="text-xs font-normal text-txt-3 ml-0.5">/ {col.maxPoints}</span>
                    )}
                  </span>
                </div>
              );
            })}
        </div>
      )}
    </article>
  );
}

