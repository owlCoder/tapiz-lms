// Istorijski trend po studentu - prisustvo po sedmicama i napredak ocena.
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useStudentFilterOptions, useStudents } from "../../../features/students";
import { useMySubjects, useSubjectStudents } from "../../../features/subjects";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { Book, Button, EmptyState, InfoBanner, Select, Surface, User, X } from "@tapizlabs/ui";
import { StudentPicker, SubjectDataFetcher, StudentProgressSection } from "../../../features/analytics";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
import { SkeletonStudentsTrendPage } from "../../../shared/components/ui/skeleton/StudentsTrendSkeleton";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { PlanGate } from "../../../features/plan";

const PAGE_SIZE = 5;

export default function StudentTrendPage() {
  const { t } = useTranslation("subjects");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [selectedSmer, setSelectedSmer] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedSubjectForStudentFilter, setSelectedSubjectForStudentFilter] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [selectedStudentId, setSelectedStudentId] = useState<number | null>(null);

  const { data: pageResult, isLoading: loadingStudents } = useStudents(
    page,
    PAGE_SIZE,
    debouncedSearch || undefined,
    selectedSmer || undefined,
    selectedYear ? Number(selectedYear) : undefined,
  );

  const students = useMemo(() => pageResult?.data ?? [], [pageResult?.data]);
  const totalItems = pageResult?.total ?? 0;
  const totalPages = pageResult?.totalPages ?? 1;

  const { data: enrolledRaw = [], isLoading: loadingEnrolled } = useSubjectStudents(selectedSubjectForStudentFilter);
  const enrolledIds = useMemo(() => {
    if (!selectedSubjectForStudentFilter) return null;
    return new Set(enrolledRaw.map((ss) => ss.student.id));
  }, [enrolledRaw, selectedSubjectForStudentFilter]);

  const visibleStudents = useMemo(() => {
    if (!enrolledIds) return students;
    return students.filter((s) => enrolledIds.has(s.id));
  }, [students, enrolledIds]);

  const { data: subjects = [], isLoading: loadingSubjects } = useMySubjects();

  const { data: filterOptions } = useStudentFilterOptions();
  const smerOptions = filterOptions?.smerOptions ?? [];
  const yearOptions = useMemo(
    () => (filterOptions?.enrollmentYearOptions ?? []).map(String),
    [filterOptions],
  );

  const selectedStudent = visibleStudents.find((s) => s.id === selectedStudentId) ?? null;
  const selectedSubjectObj = subjects.find((s) => s.id === selectedSubjectForStudentFilter) ?? null;
  const subjectsToRender = useMemo(() => {
    if (selectedSubjectObj) return [selectedSubjectObj];
    return subjects;
  }, [selectedSubjectObj, subjects]);

  const resetFilters = () => {
    setSearch("");
    setSelectedSmer("");
    setSelectedYear("");
    setSelectedSubjectForStudentFilter(null);
    setPage(1);
    setSelectedStudentId(null);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
    setSelectedStudentId(null);
  };

  const handleFilterChange = (updater: () => void) => {
    updater();
    setPage(1);
    setSelectedStudentId(null);
  };

  const subjectOptions = useMemo(() => subjects.map((s) => ({ id: s.id, name: s.name, academicYear: s.academicYear })), [subjects]);

  const isSubjectFilterLoading = selectedSubjectForStudentFilter ? loadingEnrolled : false;
  const studentPickerLoading = loadingStudents || isSubjectFilterLoading;

  const displayTotal = enrolledIds ? visibleStudents.length : totalItems;
  const displayPages = enrolledIds ? 1 : totalPages;

  return (
      <PlanGate feature="analytics" header={{ icon: <User size={18} />, title: t("trendPage.title"), subtitle: t("trendPage.subtitle") }}>
        {loadingStudents ? <SkeletonStudentsTrendPage /> : (
          <div className="space-y-5 animate-fade-in-up">
            <PageHeader
              icon={<User size={18} />}
              title={t("trendPage.title")}
              subtitle={t("trendPage.subtitle")}
              aside={<InfoBanner text={t("trendPage.info")} />}
            />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-1">
                <Surface padding="none" className="sticky top-6 overflow-hidden">
                  <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
                    <div className="grid size-9 shrink-0 place-items-center rounded-md border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-txt-1">
                      <User size={16} />
                    </div>
                    <div>
                      <div className="font-display text-sm font-semibold text-txt-1">{t("trendPage.panelTitle")}</div>
                      <div className="kicker mt-0.5 text-txt-3">{t("trendPage.panelSubtitle")}</div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <p className="text-sm text-txt-3">{t("trendPage.filterHint")}</p>

                    <div className="space-y-2">
                      <SearchInput
                        value={search}
                        onChange={handleSearchChange}
                        placeholder={t("trendPage.searchPlaceholder")}
                      />

                      <div className="flex gap-2">
                        <Select
                          value={selectedSmer}
                          onChange={(e) => handleFilterChange(() => setSelectedSmer(e.target.value))}
                          className="min-w-0 flex-1"
                        >
                          <option value="">{t("trendPage.allMajors")}</option>
                          {smerOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
                        </Select>
                        <Select
                          value={selectedYear}
                          onChange={(e) => handleFilterChange(() => setSelectedYear(e.target.value))}
                          className="min-w-0 flex-1"
                        >
                          <option value="">{t("trendPage.allYears")}</option>
                          {yearOptions.map((y) => (<option key={y} value={y}>{y}</option>))}
                        </Select>
                      </div>

                      <Select
                        value={selectedSubjectForStudentFilter ?? ""}
                        onChange={(e) =>
                          handleFilterChange(() =>
                            setSelectedSubjectForStudentFilter(e.target.value ? Number(e.target.value) : null)
                          )
                        }
                        className="w-full"
                      >
                        <option value="">{t("trendPage.allSubjects")}</option>
                        {subjectOptions.map((sub) => (<option key={sub.id} value={sub.id}>{sub.name} {sub.academicYear}</option>))}
                      </Select>

                      {(search || selectedSmer || selectedYear || selectedSubjectForStudentFilter) && (
                        <Button variant="secondary" size="sm" icon={<X size={13} />} onClick={resetFilters}>
                          {t("trendPage.clearSearch")}
                        </Button>
                      )}
                    </div>

                    {isSubjectFilterLoading && (
                      <p className="text-xs font-medium text-txt-4">{t("trendPage.loadingSubject")}</p>
                    )}

                    <StudentPicker
                      students={visibleStudents}
                      currentPage={page}
                      totalPages={displayPages}
                      totalItems={displayTotal}
                      pageSize={PAGE_SIZE}
                      onPageChange={(newPage) => setPage(newPage)}
                      selectedStudentId={selectedStudentId}
                      onSelectStudent={setSelectedStudentId}
                      loading={studentPickerLoading}
                    />

                    {selectedStudent && (
                      <Surface variant="muted" padding="sm">
                        <div className="flex items-center gap-2.5">
                          <UserInitialsAvatar firstName={selectedStudent.firstName} lastName={selectedStudent.lastName} size="md" />
                          <div className="min-w-0">
                            <div className="font-display text-sm font-semibold text-txt-1 truncate">
                              {selectedStudent.firstName} {selectedStudent.lastName}
                            </div>
                            <div className="mt-0.5 text-xs font-medium text-primary-300">
                              {selectedStudent.smer} {selectedStudent.indexNumber}/{selectedStudent.enrollmentYear}
                            </div>
                            <div className="text-txt-4 truncate text-xs">{selectedStudent.email}</div>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-1 text-xs font-medium text-txt-4">
                          <Book size={11} />
                          <span>{t("trendPage.subjectsCount", { count: subjects.length })}</span>
                        </div>
                      </Surface>
                    )}
                  </div>
                </Surface>
              </div>

              <div className="lg:col-span-2">
                {!selectedStudent && !loadingStudents && (
                  <Surface padding="none" className="overflow-hidden">
                    <EmptyState glyph="people"
                      icon={<User size={22} />}
                      title={t("trendPage.selectStudent")}
                      description={t("trendPage.selectStudentHint")}
                    />
                  </Surface>
                )}

                {selectedStudent && loadingSubjects && (
                  <PageLoadingState size="compact" />
                )}

                {selectedStudent && !loadingSubjects && subjects.length === 0 && (
                  <Surface padding="none" className="overflow-hidden">
                    <EmptyState glyph="knowledge" icon={<Book size={22} />} message={t("trendPage.noSubjects")} />
                  </Surface>
                )}

                {selectedStudent && !loadingSubjects && subjectsToRender.length > 0 && (
                  <div className="space-y-4">
                    {selectedSubjectObj && (
                      <StudentProgressSection
                        studentId={selectedStudent.id}
                        subjectId={selectedSubjectObj.id}
                        subjectName={selectedSubjectObj.name}
                      />
                    )}
                    <div className="columns-1 md:columns-2 gap-4">
                      {subjectsToRender.map((subject) => (
                        <div key={subject.id} className="mb-4 break-inside-avoid">
                          <SubjectDataFetcher subject={subject} student={selectedStudent} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </PlanGate>
  );
}
