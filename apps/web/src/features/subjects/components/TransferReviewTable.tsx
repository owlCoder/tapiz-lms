import { useNamespace } from "../../../i18n/useNamespace";
import type { ReviewCell, ReviewRow } from "../models/transferReview";

function cellText(cell: ReviewCell, missing: string) {
  if (cell.state === "none") return cell.newer || "-";
  if (cell.state === "same") return cell.newer;
  return `${cell.older} → ${cell.newer || missing}`;
}

/** One line per student; a value that is not what the older year had is marked and spelled out. */
export function TransferReviewTable({ columns, rows }: { columns: { at: number; name: string }[]; rows: ReviewRow[] }) {
  const { t } = useNamespace("subjects");

  return (
    <div className="max-h-[42dvh] overflow-auto rounded-xl border border-border">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky top-0 left-0 z-20 border-b border-border bg-ink-200 px-3 py-2 text-left text-xs font-semibold text-txt-2">{t("newYear.student")}</th>
            {columns.map((column) => (
              <th key={column.at} scope="col" className="sticky top-0 z-10 whitespace-nowrap border-b border-l border-border bg-ink-200 px-3 py-2 text-left text-xs font-semibold text-txt-2">{column.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.studentId}>
              <th scope="row" className="sticky left-0 border-b border-border bg-(--tapiz-card-bg) px-3 py-2 text-left font-normal">
                <span className="block whitespace-nowrap font-semibold text-txt-1">{row.name}</span>
                <span className="block whitespace-nowrap font-mono text-xs text-txt-3">{row.index}</span>
              </th>
              {columns.map((column) => {
                const cell = row.cells[column.at]!;
                const differs = cell.state === "different" || cell.state === "missing";
                return (
                  <td key={column.at} className={`whitespace-nowrap border-b border-l border-border px-3 py-2 tabular-nums ${differs ? "bg-(--tapiz-warning-soft) font-bold text-txt-1" : "text-txt-2"}`}>
                    {cellText(cell, t("review.missing"))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
