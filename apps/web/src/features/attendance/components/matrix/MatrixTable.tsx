import { useLayoutEffect, useRef } from "react";
import { Check, Hourglass } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import type { Mark, MatrixRow, Term } from "./matrixModel";
import { typeCode } from "./termLabel";

interface MatrixTableProps {
  terms: Term[];
  rows: MatrixRow[];
  onTerm: (term: Term) => void;
  onCell: (row: MatrixRow, term: Term) => void;
}

const EDGE = "border-b border-(--tapiz-card-border)";

/** Students down, terms across. The header opens a term, a cell one student's record. */
export function MatrixTable({ terms, rows, onTerm, onCell }: MatrixTableProps) {
  const { t } = useNamespace("attendance");
  const typeName = (type: string) => t(`sessionTypes.${type}`, { defaultValue: type });
  const day = (value: string) => new Date(value).toLocaleDateString(dateLocale(), { day: "numeric", month: "numeric" });
  const state = (mark: Mark | undefined) => t(mark === undefined ? "matrix.absent" : mark === "pending" ? "matrix.pending" : "matrix.present");

  // The latest terms are the ones being checked, so a narrow screen opens on them.
  const table = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    const box = table.current?.parentElement;
    if (box) box.scrollLeft = box.scrollWidth;
  }, [terms.length]);

  return (
    <table ref={table} className="w-max min-w-full border-separate border-spacing-0 text-sm">
      <thead>
        <tr>
          <th scope="col" className={`sticky left-0 top-0 z-30 min-w-36 bg-(--tapiz-card-bg) px-3 text-left text-xs font-semibold text-txt-3 sm:min-w-64 sm:px-4 ${EDGE}`}>{t("matrix.student")}</th>
          {terms.map((term) => (
            <th key={term.key} scope="col" className={`sticky top-0 z-20 bg-(--tapiz-card-bg) p-0.5 ${EDGE}`}>
              <button
                type="button"
                onClick={() => onTerm(term)}
                title={`${typeName(term.type)} #${term.number}`}
                aria-label={`${typeName(term.type)} #${term.number}, ${day(term.date)}`}
                className="flex w-11 cursor-pointer lg:w-14 flex-col items-center gap-0.5 rounded-lg py-1.5 hover:bg-(--tapiz-hover)"
              >
                <span className="text-3xs font-semibold text-txt-3">{typeCode(typeName(term.type))}</span>
                <span className="font-mono text-base font-bold leading-none tabular-nums text-txt-1">{term.number}</span>
                <span className="text-3xs font-medium tabular-nums text-txt-4">{day(term.date)}</span>
              </button>
            </th>
          ))}
          <th aria-hidden className={`sticky top-0 z-20 w-full bg-(--tapiz-card-bg) ${EDGE}`} />
          <th scope="col" className={`sticky right-0 top-0 z-30 bg-(--tapiz-card-bg) px-3 text-right text-xs font-semibold text-txt-3 ${EDGE}`}>{t("matrix.total")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const name = `${row.student.lastName} ${row.student.firstName}`;
          const low = terms.length > 0 && row.attended <= Math.floor(terms.length / 2);
          return (
            <tr key={row.student.id} className="group">
              <th scope="row" className={`sticky left-0 z-10 max-w-36 bg-(--tapiz-card-bg) px-3 py-1.5 text-left font-normal sm:max-w-64 sm:px-4 ${EDGE}`}>
                <span className="block truncate text-sm font-semibold text-txt-1">{name}</span>
                <span className="block truncate text-2xs text-txt-3">{row.student.smer} {row.student.indexNumber}/{row.student.enrollmentYear}</span>
              </th>
              {terms.map((term) => {
                const mark = row.marks.get(term.key);
                return (
                  <td key={term.key} className={`p-0.5 text-center group-hover:bg-(--tapiz-hover) ${EDGE}`}>
                    <button
                      type="button"
                      onClick={() => onCell(row, term)}
                      aria-label={`${name}, ${typeName(term.type)} #${term.number}: ${state(mark)}`}
                      title={state(mark)}
                      className={`inline-grid size-9 cursor-pointer place-items-center rounded-lg ${mark === undefined ? "border border-dashed border-border-hi/60 hover:border-txt-2" : mark === "pending" ? "bg-ink-300 text-txt-2" : "bg-(--tapiz-accent) text-(--tapiz-on-accent)"}`}
                    >
                      {mark === undefined ? null : mark === "pending" ? <Hourglass size={13} aria-hidden /> : <Check size={15} aria-hidden />}
                    </button>
                  </td>
                );
              })}
              <td aria-hidden className={`w-full group-hover:bg-(--tapiz-hover) lg:px-6 ${EDGE}`}>
                <span className="block h-1.5 overflow-hidden rounded-full bg-ink-300">
                  <span className={`block h-full rounded-full ${low ? "bg-signal-400" : "bg-(--tapiz-accent)"}`} style={{ width: `${terms.length ? (row.attended / terms.length) * 100 : 0}%` }} />
                </span>
              </td>
              <td className={`sticky right-0 z-10 bg-(--tapiz-card-bg) px-3 text-right ${EDGE}`}>
                <span className={`font-mono text-sm font-bold tabular-nums ${low ? "text-signal-400" : "text-txt-1"}`}>{row.attended}</span>
                <span className="font-mono text-2xs tabular-nums text-txt-4">/{terms.length}</span>
              </td>
            </tr>
          );
        })}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" className="sticky bottom-0 left-0 z-30 bg-(--tapiz-bg-surface-muted) px-3 py-2 text-left text-xs font-semibold text-txt-2 sm:px-4">{t("matrix.presentRow")}</th>
          {terms.map((term) => (
            <td key={term.key} className="sticky bottom-0 z-20 bg-(--tapiz-bg-surface-muted) text-center font-mono text-xs font-bold tabular-nums text-txt-1">{term.present}</td>
          ))}
          <td aria-hidden className="sticky bottom-0 z-20 bg-(--tapiz-bg-surface-muted)" />
          <td className="sticky bottom-0 right-0 z-30 bg-(--tapiz-bg-surface-muted)" />
        </tr>
      </tfoot>
    </table>
  );
}
