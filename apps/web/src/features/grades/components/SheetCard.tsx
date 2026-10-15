// Card displaying a score sheet name, academic year, and a link to open it.
import { useTranslation } from "react-i18next";
import { useStudentSheetView } from "../../../features/scoresheet";
import { Clipboard, NumberIcon, TextIcon, FormulaIcon, Table } from "@tapizlabs/ui";
import { ScoreBar } from "./ScoreBar";
import { effectivePassThreshold } from "../../../utils/scoreSheet";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { TableEmptyState } from "../../../shared/components/shared/TableEmptyState";

interface SheetCardProps {
  sheetId: number;
  focused?: boolean;
}

export function SheetCard({ sheetId, focused = false }: SheetCardProps) {
  const { t } = useTranslation("subjects");
  const { data: sheet, isLoading } = useStudentSheetView(sheetId);

  if (isLoading) {
    return (
      <PageLoadingState />
    );
  }

  if (!sheet) return null;

  const { row, columns } = sheet;
  const summary = row ? summarizeSheet(columns, row.computedCells) : null;

  return (
    <article id={`score-sheet-${sheetId}`} tabIndex={-1} className={`space-y-4 rounded-2xl border bg-ink-200/75 p-4 shadow-sm outline-none animate-fade-in-up sm:p-5 ${focused ? "border-primary-300 ring-2 ring-primary-300/25" : "border-border/55"}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-300/9 text-primary-300">
            <Clipboard size={17} />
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
        <TableEmptyState size="compact" glyph="grades" message={t("grades.card.notEntered")} />
      )}

      {summary && (
        <div className="flex flex-col gap-3 rounded-2xl border border-border/50 bg-ink-100/65 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-txt-3">{t("grades.card.total")}</p>
            <p className="text-2xl font-bold text-txt-1">
              {formatPoints(summary.earned)}
              <span className="ml-1 text-sm font-normal text-txt-2">/ {formatPoints(summary.max)}</span>
            </p>
            <ScoreBar value={summary.earned} max={summary.max} />
          </div>
          {summary.requirements > 0 && (
            <span className={`inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold ${summary.failed === 0 ? "border-good/25 bg-good/10 text-good" : "border-warn/25 bg-warn/10 text-warn"}`}>
              {summary.failed === 0
                ? t("grades.card.requirementsMet")
                : t("grades.card.requirementsMissing", { failed: summary.failed, total: summary.requirements })}
            </span>
          )}
        </div>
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
                  <p className="line-clamp-2 text-xs font-medium text-txt-3">{col.name}</p>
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
                  <span className={`mt-1 inline-block text-xs font-semibold ${passed ? "text-primary-300" : "text-warn"}`}>
                    {passed ? t("grades.card.passed") : t("grades.card.failed")}
                  </span>
                )}
                {threshold != null && (
                  <p className="mt-0.5 text-xs text-txt-3">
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

function formatPoints(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

/**
 * Sum of the numeric columns that have a maximum, plus how many pass thresholds are unmet.
 * Only shown when the teacher has no formula column of their own: a formula is the authoritative
 * total, and adding it to its own inputs would double count. Nothing here is a final grade.
 */
type StudentSheetView = NonNullable<ReturnType<typeof useStudentSheetView>["data"]>;

function summarizeSheet(
  columns: StudentSheetView["columns"],
  cells: Record<string, string>,
): { earned: number; max: number; requirements: number; failed: number } | null {
  if (columns.some((c) => c.type === "formula")) return null;
  const scored = columns.filter((c) => c.type === "number" && c.maxPoints);
  if (scored.length < 2) return null;
  let earned = 0;
  let max = 0;
  let requirements = 0;
  let failed = 0;
  for (const col of scored) {
    const value = parseFloat(cells[col.id] ?? "");
    max += col.maxPoints ?? 0;
    if (!isNaN(value)) earned += value;
    const threshold = effectivePassThreshold(col);
    if (threshold != null) {
      requirements += 1;
      if (isNaN(value) || value < threshold) failed += 1;
    }
  }
  return { earned, max, requirements, failed };
}
