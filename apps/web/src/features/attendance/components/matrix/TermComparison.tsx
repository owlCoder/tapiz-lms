import { useNamespace } from "../../../../i18n/useNamespace";
import type { MatrixRow } from "./matrixModel";

interface TermComparisonProps {
  first: string;
  second: string;
  firstKey: string;
  secondKey: string;
  rows: MatrixRow[];
}

/** Who was at both of two terms, at one of them or at neither. */
export function TermComparison({ first, second, firstKey, secondKey, rows }: TermComparisonProps) {
  const { t } = useNamespace("attendance");
  const groups = [
    { key: "both", label: t("matrix.both"), rows: rows.filter((row) => row.marks.has(firstKey) && row.marks.has(secondKey)) },
    { key: "first", label: t("matrix.only", { term: first }), rows: rows.filter((row) => row.marks.has(firstKey) && !row.marks.has(secondKey)) },
    { key: "second", label: t("matrix.only", { term: second }), rows: rows.filter((row) => !row.marks.has(firstKey) && row.marks.has(secondKey)) },
    { key: "neither", label: t("matrix.neither"), rows: rows.filter((row) => !row.marks.has(firstKey) && !row.marks.has(secondKey)) },
  ];

  return (
    <div className="space-y-1">
      {groups.map((group) => (
        <details key={group.key} className="rounded-xl border border-(--tapiz-card-border)">
          <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2 text-sm font-semibold text-txt-1">
            <span>{group.label}</span>
            <span className="font-mono tabular-nums">{group.rows.length}</span>
          </summary>
          <p className="border-t border-(--tapiz-card-border) px-3 py-2 text-sm text-txt-2">
            {group.rows.map((row) => `${row.student.lastName} ${row.student.firstName}`).join(", ") || t("matrix.nobody")}
          </p>
        </details>
      ))}
    </div>
  );
}
