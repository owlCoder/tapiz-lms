import { Button, Select, X } from "@tapizlabs/ui";
import { ListSearchInput } from "../../../../shared/components/ui/ListSearchInput";
import { SelectList } from "../../../../shared/components/ui/SelectList";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import type { Subject } from "../../../../shared/models/Subject";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { useStudentActivityList } from "../../hooks/useStudentActivityList";

interface StudentListPanelProps {
  list: ReturnType<typeof useStudentActivityList>;
  subjects: Subject[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function StudentListPanel({ list, subjects, selectedId, onSelect }: StudentListPanelProps) {
  const { t } = useNamespace("subjects");
  const { filters, change } = list;

  return (
    <SelectList
      items={list.students.map((student) => ({
        id: student.id,
        title: `${student.lastName} ${student.firstName}`,
        meta: `${student.smer} ${student.indexNumber}/${student.enrollmentYear}`,
      }))}
      selectedId={selectedId}
      onSelect={onSelect}
      loading={list.loading}
      empty={t("trendPage.pickerEmpty")}
      header={(
        <div data-help="search" className="space-y-2">
          <ListSearchInput className="w-full" value={filters.search} onChange={(search) => change({ search })} placeholder={t("trendPage.searchPlaceholder")} />
          <div className="grid grid-cols-2 gap-2">
            <Select value={filters.smer} onChange={(e) => change({ smer: e.target.value })}>
              <option value="">{t("trendPage.allMajors")}</option>
              {list.smerOptions.map((smer) => <option key={smer} value={smer}>{smer}</option>)}
            </Select>
            <Select value={filters.year} onChange={(e) => change({ year: e.target.value })}>
              <option value="">{t("trendPage.allYears")}</option>
              {list.yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
            </Select>
          </div>
          <Select className="w-full" value={filters.subjectId ?? ""} onChange={(e) => change({ subjectId: e.target.value ? Number(e.target.value) : null })}>
            <option value="">{t("trendPage.allSubjects")}</option>
            {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.name} {subject.academicYear}</option>)}
          </Select>
          {list.filtered && (
            <Button variant="ghost" size="sm" icon={<X size={13} />} onClick={list.reset}>{t("trendPage.clearSearch")}</Button>
          )}
        </div>
      )}
      footer={list.totalPages > 1 ? (
        <Pagination page={list.page} totalPages={list.totalPages} onChange={list.setPage} totalItems={list.total} pageSize={list.pageSize} />
      ) : undefined}
    />
  );
}
