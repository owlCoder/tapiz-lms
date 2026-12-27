import { Book, Button, Calendar, Panel, RefreshCw, RotateCcw, UserCheck, EmptyState, Search, UserPlus, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { SortHeader } from "../../../shared/components/ui/SortHeader";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { RegisteredStudentRow, REGISTERED_COLUMNS } from "./RegisteredStudentRow";
import type { RegisteredStudentsPanelProps } from "./RegisteredStudentsPanel.types";

/** Every approved student: searched, filtered and ordered by the server, one page at a time. */
export function RegisteredStudentsPanel(props: RegisteredStudentsPanelProps) {
  const { students, total, loading, search, years, majors, year, major, sort, onSortChange, page, totalPages } = props;
  const { t } = useNamespace("subjects");
  const filtering = year !== null || major !== null || search.trim().length > 0;

  return (
    <Panel
      title={t("studentsPage.panelTitle")}
      icon={<UserCheck size={17} />}
      count={total}
      action={<Button size="sm" variant="ghost" icon={<RefreshCw size={15} />} loading={props.refreshing} onClick={props.onRefresh}>{t("studentsPage.refresh")}</Button>}
    >
      <div className="space-y-2 border-t border-(--tapiz-card-border) px-4 py-3">
        <div data-help="search">
          <SearchInput value={search} onChange={props.onSearchChange} placeholder={t("studentsPage.searchPlaceholder")} />
        </div>
        {(years.length > 1 || majors.length > 1 || year !== null || major !== null) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {years.length > 1 && years.map((value) => (
              <FilterChip key={value} icon={<Calendar size={13} />} label={value} active={year === value} onClick={() => props.onYearChange(year === value ? null : value)} />
            ))}
            {majors.length > 1 && majors.map((value) => (
              <FilterChip key={value} icon={<Book size={13} />} label={value} active={major === value} onClick={() => props.onMajorChange(major === value ? null : value)} />
            ))}
            {(year !== null || major !== null) && (
              <button type="button" onClick={props.onClearFilters} className="inline-flex h-8 cursor-pointer items-center gap-1.5 px-2 text-xs font-semibold text-txt-3 hover:text-txt-1">
                <RotateCcw size={13} />
                {t("enrollment.clearFilter")}
              </button>
            )}
          </div>
        )}
      </div>

      <div data-help="table">
        <div className={`${REGISTERED_COLUMNS} min-h-12 border-t border-(--tapiz-card-border) bg-(--tapiz-bg-soft) py-2`}>
          <SortHeader column="lastName" sort={sort} onSort={onSortChange} className="justify-self-start">{t("students.table.name")}</SortHeader>
          <SortHeader column="indexNumber" sort={sort} onSort={onSortChange} className="justify-self-start">{t("students.table.index")}</SortHeader>
          <span className="hidden md:block"><SortHeader column="grupa" sort={sort} onSort={onSortChange}>{t("students.table.group")}</SortHeader></span>
        </div>
        {loading ? (
          <div className="border-t border-(--tapiz-card-border) p-4"><SkeletonRows /></div>
        ) : students.length === 0 ? (
          <EmptyState
            surface={false}
            size="compact"
            className="border-t border-(--tapiz-card-border)"
            icon={filtering ? <Search /> : <Users />}
            title={t(filtering ? "studentsPage.empty" : "students.table.empty")}
            description={t(filtering ? "enrollment.emptyFilteredHint" : "students.table.emptyHint")}
            action={filtering
              ? <Button size="sm" variant="secondary" icon={<RotateCcw size={15} />} onClick={props.onClearFilters}>{t("enrollment.clearFilter")}</Button>
              : <Button size="sm" variant="primary" icon={<UserPlus size={15} />} onClick={props.onAdd}>{t("studentsPage.newStudent")}</Button>}
          />
        ) : (
          <ul>
            {students.map((student) => (
              <RegisteredStudentRow
                key={student.id}
                student={student}
                resetting={props.resettingId === student.id}
                onEdit={() => props.onEdit(student)}
                onReset={() => props.onReset(student)}
              />
            ))}
          </ul>
        )}
      </div>
      {totalPages > 1 && (
        <div className="px-4 pb-3">
          <Pagination page={page} totalPages={totalPages} onChange={props.onPageChange} />
        </div>
      )}
    </Panel>
  );
}
