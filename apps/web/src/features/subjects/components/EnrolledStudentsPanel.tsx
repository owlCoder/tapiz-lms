import { useMemo, useState } from "react";
import { Button, CheckSquare, Checkbox, ConfirmDialog, Panel, UserMinus, UserPlus, Users, X, EmptyState, RotateCcw, Search } from "@tapizlabs/ui";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SelectionBar } from "../../../shared/components/ui/SelectionBar";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { useNamespace } from "../../../i18n/useNamespace";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { sortEnrolled, type EnrolledSort } from "../models/enrolledSort";
import { fullName, indexLabel } from "../../../utils/studentNames";
import { toggled } from "../models/toggled";
import { EnrolledRow } from "./EnrolledRow";
import { SortHeader } from "../../../shared/components/ui/SortHeader";
import { StudentFilters } from "./StudentFilters";

const STUDENTS_PER_PAGE = 10;

interface EnrolledStudentsPanelProps {
  students: StudentSubject[];
  loading: boolean;
  page: number;
  onPageChange: (page: number) => void;
  /** The student being removed right now. */
  busyId: number | null;
  onUnenroll: (studentId: number) => void;
  removingAll: boolean;
  onBatchUnenroll: (studentIds: number[]) => Promise<void>;
  onAdd: () => void;
}

/** Who is on the subject: searched, ordered, and removed one by one or many at once. */
export function EnrolledStudentsPanel({ students, loading, page, onPageChange, busyId, onUnenroll, removingAll, onBatchUnenroll, onAdd }: EnrolledStudentsPanelProps) {
  const { t } = useNamespace("subjects");
  const [search, setSearch] = useState("");
  const [years, setYears] = useState<Set<number>>(new Set());
  const [majors, setMajors] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<EnrolledSort>({ key: "index", descending: false });
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const query = useDebounce(search, 300).trim().toLowerCase();

  const filtered = useMemo(() => sortEnrolled(students.filter(({ student }) => (
    (years.size === 0 || years.has(student.enrollmentYear))
    && (majors.size === 0 || majors.has(student.smer))
    && (!query || [fullName(student), `${student.firstName} ${student.lastName}`, indexLabel(student)]
      .some((text) => text.toLowerCase().includes(query)))
  )), sort), [students, years, majors, query, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / STUDENTS_PER_PAGE));
  const current = Math.min(page, totalPages);
  const shown = filtered.slice((current - 1) * STUDENTS_PER_PAGE, current * STUDENTS_PER_PAGE);
  const filtering = years.size > 0 || majors.size > 0 || search.trim().length > 0;
  // Only students who are still on the subject count, so a removed one drops out of the choice.
  const chosen = students.filter(({ student }) => picked.has(student.id)).map(({ student }) => student.id);
  const allPicked = filtered.length > 0 && filtered.every(({ student }) => picked.has(student.id));

  const clearFilters = () => { setSearch(""); setYears(new Set()); setMajors(new Set()); onPageChange(1); };

  return (
    <Panel
      title={t("enrollment.panelTitle")}
      icon={<Users size={17} />}
      count={students.length}
      action={<Button size="sm" variant="primary" icon={<UserPlus size={15} />} onClick={onAdd}>{t("enrollment.add")}</Button>}
    >
      {loading ? (
        <div className="border-t border-(--tapiz-card-border) p-4"><SkeletonRows /></div>
      ) : students.length === 0 ? (
        <EmptyState
          surface={false}
          size="compact"
          className="border-t border-(--tapiz-card-border)"
          icon={<Users />}
          title={t("enrollment.emptyEnrolled")}
          description={t("enrollment.emptyEnrolledHint")}
          action={<Button size="sm" variant="primary" icon={<UserPlus size={15} />} onClick={onAdd}>{t("enrollment.add")}</Button>}
        />
      ) : (
        <>
          <div className="border-t border-(--tapiz-card-border) px-4 py-3">
            <StudentFilters
              search={search}
              onSearchChange={(value) => { setSearch(value); onPageChange(1); }}
              years={[...new Set(students.map(({ student }) => student.enrollmentYear))].sort((a, b) => b - a)}
              activeYears={years}
              onToggleYear={(year) => { setYears((set) => toggled(set, year)); onPageChange(1); }}
              majors={[...new Set(students.map(({ student }) => student.smer))].sort()}
              activeMajors={majors}
              onToggleMajor={(major) => { setMajors((set) => toggled(set, major)); onPageChange(1); }}
              onClear={filtering ? clearFilters : undefined}
            />
          </div>

          {/* The column names, or what can be done with the chosen students. */}
          {chosen.length > 0 ? (
            <SelectionBar label={t("enrollment.picked", { value: chosen.length })} className="border-t border-(--tapiz-card-border)">
              {!allPicked && (
                <Button size="sm" variant="secondary" icon={<CheckSquare size={15} />} onClick={() => setPicked(new Set(filtered.map(({ student }) => student.id)))}>{t("enrollment.pickAll")}</Button>
              )}
              <Button size="sm" variant="secondary" icon={<X size={15} />} onClick={() => setPicked(new Set())}>{t("enrollment.clearPicked")}</Button>
              <Button size="sm" variant="secondary" icon={<UserMinus size={15} />} loading={removingAll} disabled={busyId !== null} onClick={() => setConfirming(true)}>
                {t("enrollment.unenrollPicked")}
              </Button>
            </SelectionBar>
          ) : (
            <div className="grid min-h-12 grid-cols-[1.125rem_minmax(0,1fr)_auto] items-center gap-x-3 border-t border-(--tapiz-card-border) bg-(--tapiz-bg-soft) px-4 py-2 sm:grid-cols-[1.125rem_minmax(0,1fr)_7.5rem_6rem_6.5rem]">
              <Checkbox checked={false} onChange={() => setPicked(new Set(filtered.map(({ student }) => student.id)))} aria-label={t("enrollment.pickAll")} disabled={filtered.length === 0} />
              <SortHeader column="name" sort={sort} onSort={setSort} className="justify-self-start">{t("enrollment.columns.student")}</SortHeader>
              <SortHeader column="index" sort={sort} onSort={setSort} className="justify-self-start">{t("enrollment.columns.index")}</SortHeader>
              <span className="hidden sm:block"><SortHeader column="enrolledAt" sort={sort} onSort={setSort}>{t("enrollment.columns.enrolledAt")}</SortHeader></span>
            </div>
          )}

          {filtered.length === 0 ? (
            <EmptyState
              surface={false}
              size="compact"
              className="border-t border-(--tapiz-card-border)"
              icon={<Search />}
              title={t("enrollment.emptyFiltered")}
              description={t("enrollment.emptyFilteredHint")}
              action={<Button size="sm" variant="secondary" icon={<RotateCcw size={15} />} onClick={clearFilters}>{t("enrollment.clearFilter")}</Button>}
            />
          ) : (
            <ul>
              {shown.map((enrollment) => (
                <EnrolledRow
                  key={enrollment.id}
                  enrollment={enrollment}
                  picked={picked.has(enrollment.student.id)}
                  busy={busyId === enrollment.student.id}
                  onPick={() => setPicked((set) => toggled(set, enrollment.student.id))}
                  onUnenroll={() => onUnenroll(enrollment.student.id)}
                />
              ))}
            </ul>
          )}
          {totalPages > 1 && (
            <div className="px-4 pb-3">
              <Pagination page={current} totalPages={totalPages} onChange={onPageChange} />
            </div>
          )}
        </>
      )}

      {confirming && (
        <ConfirmDialog
          title={t("enrollment.unenrollConfirmTitle", { count: chosen.length })}
          description={t("enrollment.unenrollConfirmDescription")}
          confirmLabel={t("enrollment.unenroll")}
          danger
          icon={<UserMinus size={18} />}
          confirmIcon={<UserMinus size={15} />}
          onConfirm={() => { void onBatchUnenroll(chosen); setPicked(new Set()); setConfirming(false); }}
          onCancel={() => setConfirming(false)}
        />
      )}
    </Panel>
  );
}
