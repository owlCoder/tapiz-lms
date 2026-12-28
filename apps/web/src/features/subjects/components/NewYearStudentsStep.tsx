import { useState } from "react";
import { Checkbox, EmptyState, InfoBanner, Search, Select, Users } from "@stative/ui";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { useNamespace } from "../../../i18n/useNamespace";
import type { SheetFull } from "../../../shared/models/SheetFull";
import { toggled } from "../models/toggled";
import { orderedColumns, type Candidate } from "../models/newYear";

interface NewYearStudentsStepProps {
  sheets: SheetFull[];
  students: Candidate[];
  /** Table rows typed in by hand, which have no account to enroll. */
  unlinkedRows: number;
  picked: ReadonlySet<number>;
  onPick: (studentIds: Set<number>) => void;
  columns: ReadonlySet<number>;
  onColumns: (columnIds: Set<number>) => void;
  /** False when the score table is not copied, so there is nowhere to put the points. */
  canCarryPoints: boolean;
}

/** The old score table with a box on every student and every column that may be carried over. */
export function NewYearStudentsStep({ sheets, students, unlinkedRows, picked, onPick, columns, onColumns, canCarryPoints }: NewYearStudentsStepProps) {
  const { t } = useNamespace("subjects");
  const [sheetId, setSheetId] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  if (students.length === 0) {
    return <EmptyState surface={false} size="compact" icon={<Users />} title={t("newYear.noStudents")} description={t("newYear.noStudentsHint")} />;
  }

  const sheet = sheets.find((item) => item.id === sheetId) ?? sheets[0];
  const shownColumns = sheet ? orderedColumns(sheet) : [];
  const rows = new Map((sheet?.rows ?? []).flatMap((row) => (row.studentId === null ? [] : [[row.studentId, row] as const])));
  const wanted = query.trim().toLowerCase();
  const shown = students.filter((student) => !wanted || `${student.index} ${student.name}`.toLowerCase().includes(wanted));
  const allShown = shown.length > 0 && shown.every((student) => picked.has(student.studentId));

  const pickShown = () => {
    const next = new Set(picked);
    for (const student of shown) {
      if (allShown) next.delete(student.studentId);
      else next.add(student.studentId);
    }
    onPick(next);
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-txt-2">{t(canCarryPoints ? "newYear.studentsHint" : "newYear.studentsOnlyHint")}</p>
      <div className="flex flex-wrap items-center gap-2">
        {sheets.length > 1 && sheet && (
          <Select aria-label={t("newYear.sheetLabel")} className="input-field" value={sheet.id} onChange={(event) => setSheetId(Number(event.target.value))}>
            {sheets.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        )}
        <div className="min-w-48 flex-1"><SearchInput value={query} onChange={setQuery} placeholder={t("newYear.search")} /></div>
        <p role="status" className="text-xs font-semibold tabular-nums text-txt-2">{t("newYear.pickedSummary", { students: picked.size, columns: columns.size })}</p>
      </div>
      <div className="max-h-[46dvh] overflow-auto rounded-xl border border-border">
        <table className="w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th scope="col" className="sticky top-0 left-0 z-20 border-b border-border bg-ink-200 px-3 py-2 text-left align-bottom">
                <span className="flex items-center gap-2.5">
                  <Checkbox checked={allShown} onChange={pickShown} aria-label={t("newYear.pickAll")} />
                  <span className="text-xs font-semibold text-txt-2">{t("newYear.student")}</span>
                </span>
              </th>
              {shownColumns.map((column) => (
                <th key={column.id} scope="col" className="sticky top-0 z-10 border-b border-l border-border bg-ink-200 px-3 py-2 text-left align-bottom text-xs font-semibold text-txt-2">
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    {column.type !== "formula" && (
                      <Checkbox
                        checked={canCarryPoints && columns.has(column.id)}
                        disabled={!canCarryPoints}
                        onChange={() => onColumns(toggled(columns, column.id))}
                        aria-label={t("newYear.carryColumn", { name: column.name })}
                      />
                    )}
                    <span>
                      {column.name}
                      <span className="block font-medium text-txt-3">
                        {column.type === "formula" ? t("newYear.computed") : column.maxPoints !== null ? t("newYear.outOf", { max: column.maxPoints }) : ""}
                      </span>
                    </span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((student) => {
              const chosen = picked.has(student.studentId);
              const row = rows.get(student.studentId);
              const tone = chosen ? "bg-(--tapiz-accent-soft)" : "bg-(--tapiz-card-bg)";
              return (
                <tr key={student.studentId} onClick={() => onPick(toggled(picked, student.studentId))} className="cursor-pointer">
                  <th scope="row" className={`sticky left-0 border-b border-border px-3 py-2 text-left font-normal ${chosen ? "bg-ink-300" : "bg-(--tapiz-card-bg)"}`}>
                    <span className="flex items-center gap-2.5">
                      <span onClick={(event) => event.stopPropagation()}>
                        <Checkbox checked={chosen} onChange={() => onPick(toggled(picked, student.studentId))} aria-label={`${student.index} ${student.name}`} />
                      </span>
                      <span className="min-w-0">
                        <span className="block whitespace-nowrap font-semibold text-txt-1">{student.name}</span>
                        <span className="block whitespace-nowrap font-mono text-xs text-txt-3">{student.index}</span>
                      </span>
                    </span>
                  </th>
                  {shownColumns.map((column) => (
                    <td key={column.id} className={`border-b border-l border-border px-3 py-2 tabular-nums ${tone} ${chosen && columns.has(column.id) ? "font-bold text-txt-1" : "text-txt-2"}`}>
                      {row?.computedCells[column.id] || "-"}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <EmptyState surface={false} size="inline" icon={<Search />} title={t("selector.noResults")} />}
      </div>
      {unlinkedRows > 0 && <InfoBanner text={t("newYear.unlinked", { value: unlinkedRows })} />}
    </div>
  );
}
