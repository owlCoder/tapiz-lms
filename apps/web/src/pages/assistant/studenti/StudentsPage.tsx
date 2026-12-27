import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BaseModal, Button, Clock, UserPlus } from "@tapizlabs/ui";
import {
  PendingStudentsPanel,
  RegisteredStudentsPanel,
  useStudentFilterOptions,
  useStudents,
  usePendingStudents,
  type StudentSort,
} from "../../../features/students";
import { useNamespace } from "../../../i18n/useNamespace";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { useStudentsPageActions, StudentsPageDialogs } from "./students-page";

const PER_PAGE = 12;

export default function StudentsPage() {
  const { t } = useNamespace("subjects");
  const actions = useStudentsPageActions();

  const [reviewing, setReviewing] = useState(false);
  const [page, setPage] = useState(1);
  const [year, setYear] = useState<number | null>(null);
  const [major, setMajor] = useState<string | null>(null);
  const [sort, setSort] = useState<StudentSort>({ key: "lastName", descending: false });
  // The address can carry a search (the search dialog opens a student this way).
  const [searchParams] = useSearchParams();
  const linked = searchParams.get("search") ?? "";
  const [search, setSearch] = useState(linked);
  const [followed, setFollowed] = useState(linked);
  if (linked !== followed) {
    setFollowed(linked);
    setSearch(linked);
    setPage(1);
  }

  const debouncedSearch = useDebounce(search, 350);
  const { data: result, isLoading, isFetching, refetch } = useStudents(
    page, PER_PAGE, debouncedSearch, major ?? undefined, year ?? undefined, sort.key, sort.descending ? "desc" : "asc",
  );
  const { data: filterOptions } = useStudentFilterOptions();
  const { data: pending = [], isLoading: loadingPending } = usePendingStudents();
  const total = result?.total ?? 0;

  /** Whatever narrows or reorders the list starts it from the first page. */
  const fromStart = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <ScreenTitle title={t("studentsPage.title")} subtitle={result ? t("studentsPage.count", { count: total }) : undefined}>
        {pending.length > 0 && (
          <Button variant="secondary" icon={<Clock size={15} />} onClick={() => setReviewing(true)}>
            {`${t("studentsPage.pendingTab")} (${pending.length})`}
          </Button>
        )}
        <Button variant="primary" icon={<UserPlus size={15} />} onClick={() => actions.setAddStudentOpen(true)}>
          {t("studentsPage.newStudent")}
        </Button>
      </ScreenTitle>

      <RegisteredStudentsPanel
        students={result?.data ?? []}
        total={total}
        loading={isLoading}
        search={search}
        onSearchChange={fromStart(setSearch)}
        years={filterOptions?.enrollmentYearOptions ?? []}
        majors={filterOptions?.smerOptions ?? []}
        year={year}
        major={major}
        onYearChange={fromStart(setYear)}
        onMajorChange={fromStart(setMajor)}
        onClearFilters={() => { setSearch(""); setYear(null); setMajor(null); setPage(1); }}
        sort={sort}
        onSortChange={fromStart(setSort)}
        page={page}
        totalPages={result?.totalPages ?? 1}
        onPageChange={setPage}
        onAdd={() => actions.setAddStudentOpen(true)}
        refreshing={isFetching}
        onRefresh={() => { void refetch(); }}
        resettingId={actions.resetPassword.isPending ? (actions.confirmStudent?.id ?? null) : null}
        onEdit={actions.setEditStudent}
        onReset={actions.setConfirmStudent}
      />

      <BaseModal isOpen={reviewing} onClose={() => setReviewing(false)} size="xl" title={t("studentsPage.pendingTitle")} icon={<Clock size={20} />}>
        <PendingStudentsPanel students={pending} loading={loadingPending} onApprove={actions.setConfirmApprove} onDelete={actions.setConfirmDelete} />
      </BaseModal>

      <StudentsPageDialogs actions={actions} />
    </div>
  );
}
