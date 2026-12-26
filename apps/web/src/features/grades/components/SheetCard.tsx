// Card displaying a score sheet name, academic year, and a link to open it.
import { useTranslation } from "react-i18next";
import { useStudentSheetView } from "../../../features/scoresheet";
import { CheckCircle, Clipboard, WarningTriangle } from "@tapizlabs/ui";
import { GradePath } from "./GradePath";
import { gradeTotal } from "../models/gradePath";
import "./score-parts.css";
import { ScoreBar } from "./ScoreBar";
import { summarizeSheet } from "../models/summarizeSheet";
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
  const total = row ? gradeTotal(columns, row.computedCells) : null;

  return (
    <article id={`score-sheet-${sheetId}`} tabIndex={-1} className={`tapiz-card space-y-4 p-4 outline-none animate-fade-in-up sm:p-5 ${focused ? "ring-2 ring-txt-1" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="tapiz-icon-tile flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <Clipboard size={17} />
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold text-txt-1">{sheet.sheetName}</p>
            <p className="mt-0.5 text-xs text-txt-3">{sheet.academicYear}</p>
          </div>
        </div>
        {row ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-3 py-1 text-xs font-medium text-txt-1">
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

      {total ? (
        <GradePath total={total} />
      ) : summary ? (
        <div className="min-w-0">
          <p className="text-xs font-semibold text-txt-3">{t("grades.card.total")}</p>
          <p className="text-2xl font-bold text-txt-1">
            {formatPoints(summary.earned)}
            <span className="ml-1 text-sm font-normal text-txt-2">/ {formatPoints(summary.max)}</span>
          </p>
          <ScoreBar value={summary.earned} max={summary.max} />
        </div>
      ) : null}

      {summary && summary.requirements > 0 && (
        <p className={`m-0 text-sm font-semibold ${summary.failed === 0 ? "text-good" : "text-warn"}`}>
          {summary.failed === 0
            ? t("grades.card.requirementsMet")
            : t("grades.card.requirementsMissing", { failed: summary.failed, total: summary.requirements })}
        </p>
      )}

      {row && columns.length > 0 && (
        <div className="overflow-x-auto">
          <table className="score-parts">
            <caption className="sr-only">{t("grades.parts.caption", { sheet: sheet.sheetName })}</caption>
            <thead>
              <tr>
                <th scope="col">{t("grades.parts.part")}</th>
                <th scope="col">{t("grades.parts.earned")}</th>
                <th scope="col">{t("grades.parts.max")}</th>
                <th scope="col">{t("grades.parts.requirement")}</th>
                <th scope="col">{t("grades.parts.state")}</th>
              </tr>
            </thead>
            <tbody>
              {columns.filter((col) => col.type !== "formula").map((col) => {
                const raw = row.computedCells[col.id] ?? "";
                const num = parseFloat(raw);
                const isNumeric = col.type !== "text" && !isNaN(num);
                const threshold = col.type === "text" ? null : effectivePassThreshold(col);
                const passed = isNumeric && threshold != null ? num >= threshold : null;
                return (
                  <tr key={col.id}>
                    <th scope="row">{col.name}</th>
                    <td data-label={t("grades.parts.earned")} className="font-bold">
                      {isNumeric ? formatPoints(num) : raw || "–"}
                    </td>
                    <td data-label={t("grades.parts.max")}>{col.maxPoints ?? "–"}</td>
                    <td data-label={t("grades.parts.requirement")}>
                      {threshold != null ? t("grades.card.passReq", { threshold: formatPoints(threshold) }) : "–"}
                    </td>
                    <td data-label={t("grades.parts.state")}>
                      {passed === null ? (
                        <span className="score-chip">{raw === "" ? t("grades.card.pending") : t("grades.card.evidented")}</span>
                      ) : (
                        <span className={`score-chip ${passed ? "is-passed" : "is-failed"}`}>
                          {passed ? <CheckCircle size={13} aria-hidden /> : <WarningTriangle size={13} aria-hidden />}
                          {passed ? t("grades.card.passed") : t("grades.card.failed")}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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
                  <span className="text-sm font-bold text-txt-1">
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
