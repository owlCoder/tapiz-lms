import { useState } from "react";
import { BaseModal, Button, CheckSquare, UserPlus, X, EmptyState, RotateCcw, Search, Users } from "@tapizlabs/ui";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { useNamespace } from "../../../i18n/useNamespace";
import type { Student } from "../../../shared/models/Student";
import type { AvailableFilters } from "../types";
import { PickedStudents } from "../../../shared/components/ui/students/PickedStudents";
import { StudentPickRow } from "../../../shared/components/ui/students/StudentPickRow";
import { StudentFilters } from "./StudentFilters";

export interface EnrollStudentsDialogProps {
  subjectName: string;
  students: Student[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  filters: AvailableFilters;
  onFilterChange: (key: string, value: unknown) => void;
  onPageChange: (page: number) => void;
  enrolling: boolean;
  /** Resolves to true when the students were enrolled. */
  onEnroll: (studentIds: number[]) => Promise<boolean>;
  onClose: () => void;
}

/** Choose students who are not on the subject yet, then enroll them all at once. */
export function EnrollStudentsDialog({ subjectName, students, total, page, totalPages, loading, filters, onFilterChange, onPageChange, enrolling, onEnroll, onClose }: EnrollStudentsDialogProps) {
  const { t } = useNamespace("subjects");
  const [picked, setPicked] = useState<Map<number, Student>>(new Map());
  const year = filters.enrollmentYear ? Number(filters.enrollmentYear) : null;
  const filtering = Boolean(filters.smer || filters.enrollmentYear || filters.search);
  const pageTaken = students.length > 0 && students.every((student) => picked.has(student.id));

  const pick = (chosen: Student[], on: boolean) => setPicked((current) => {
    const next = new Map(current);
    for (const student of chosen) {
      if (on) next.set(student.id, student);
      else next.delete(student.id);
    }
    return next;
  });
  const enroll = async () => {
    if (await onEnroll([...picked.keys()])) onClose();
  };

  const clearFilters = () => ["smer", "enrollmentYear", "search"].forEach((key) => onFilterChange(key, ""));

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="2xl"
      icon={<UserPlus size={18} />}
      title={t("enrollment.dialogTitle")}
      subtitle={subjectName}
      closeOnBackdrop={picked.size === 0}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("enrollment.close")}</Button>
          <Button variant="primary" icon={<UserPlus size={15} />} loading={enrolling} disabled={picked.size === 0} onClick={() => void enroll()}>
            {picked.size > 0 ? t("enrollment.enrollPicked", { value: picked.size }) : t("enrollment.enroll")}
          </Button>
        </>
      )}
    >
      <div className="grid min-h-96 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0">
          <StudentFilters
            search={filters.search}
            onSearchChange={(value) => onFilterChange("search", value)}
            years={year !== null ? [year] : [...new Set(students.map((s) => s.enrollmentYear))].sort((a, b) => b - a)}
            activeYears={new Set(year !== null ? [year] : [])}
            onToggleYear={(value) => onFilterChange("enrollmentYear", value === year ? "" : value)}
            majors={filters.smer ? [filters.smer] : [...new Set(students.map((s) => s.smer))].sort()}
            activeMajors={new Set(filters.smer ? [filters.smer] : [])}
            onToggleMajor={(value) => onFilterChange("smer", value === filters.smer ? "" : value)}
            onClear={filtering ? clearFilters : undefined}
          />
          {loading ? (
            <SkeletonRows />
          ) : students.length === 0 ? (
            <EmptyState
              surface={false}
              size="compact"
              icon={filtering ? <Search /> : <Users />}
              title={t(filtering ? "enrollment.emptyFiltered" : "enrollment.emptyAvailable")}
              description={t(filtering ? "enrollment.emptyFilteredHint" : "enrollment.emptyAvailableHint")}
              action={filtering ? <Button size="sm" variant="secondary" icon={<RotateCcw size={15} />} onClick={clearFilters}>{t("enrollment.clearFilter")}</Button> : undefined}
            />
          ) : (
            <>
              <div className="mb-1.5 mt-3 flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-txt-3">{t("enrollment.availableCount", { value: total })}</p>
                <Button size="sm" variant="ghost" icon={pageTaken ? <X size={15} /> : <CheckSquare size={15} />} onClick={() => pick(students, !pageTaken)}>
                  {t(pageTaken ? "enrollment.clearPicked" : "enrollment.pickAll")}
                </Button>
              </div>
              <ul className="overflow-hidden rounded-xl border border-border">
                {students.map((student) => (
                  <StudentPickRow key={student.id} student={student} picked={picked.has(student.id)} onPick={() => pick([student], !picked.has(student.id))} />
                ))}
              </ul>
              {totalPages > 1 && <div className="mt-3"><Pagination page={page} totalPages={totalPages} onChange={onPageChange} /></div>}
            </>
          )}
        </div>
        <PickedStudents students={[...picked.values()]} onRemove={(id) => setPicked((current) => { const next = new Map(current); next.delete(id); return next; })} />
      </div>
    </BaseModal>
  );
}
