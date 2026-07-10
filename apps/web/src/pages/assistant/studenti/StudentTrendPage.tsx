// Istorijski trend po studentu — prisustvo po sedmicama i napredak ocena.
import { useState, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { useStudentFilterOptions, useStudents } from "../../../features/students";
import { useMySubjects, useSubjectStudents } from "../../../features/subjects";
import { useDebounce } from "../../../shared/hooks/useDebounce";
import { User, Book, Search, X } from "@tapizlabs/ui";
import { StudentPicker, SubjectDataFetcher, StudentProgressSection } from "../../../features/analytics";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
import { SkeletonStudentsTrendPage } from "../../../shared/components/ui/skeleton/StudentsTrendSkeleton";
import { InfoBanner } from "@tapizlabs/ui";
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

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const students = pageResult?.data ?? [];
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

  const resetFilters = useCallback(() => {
    setSearch("");
    setSelectedSmer("");
    setSelectedYear("");
    setSelectedSubjectForStudentFilter(null);
    setPage(1);
    setSelectedStudentId(null);
  }, []);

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
    <Layout wide>
      <PlanGate feature="analytics">
        {loadingStudents ? <SkeletonStudentsTrendPage /> : (
          <div className="space-y-5 animate-fade-in-up">
            <PageHeader
              icon={<User size={18} className="text-primary-300 mt-1" />}
              title={t("trendPage.title")}
              subtitle={t("trendPage.subtitle")}
            />

            <InfoBanner text={t("trendPage.info")} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-1">
                <div className="rounded-lg border border-border bg-ink-200 sticky top-6 overflow-hidden">
                  <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
                    <div className="grid size-8 shrink-0 place-items-center rounded-md border border-primary-300/15 bg-tint-lavender text-primary-300">
                      <User size={16} />
                    </div>
                    <div>
                      <div className="font-display text-sm font-semibold text-txt-1">{t("trendPage.panelTitle")}</div>
                      <div className="kicker mt-0.5 text-txt-3">{t("trendPage.panelSubtitle")}</div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="kicker text-txt-4">{t("trendPage.filterHint")}</div>

                    <div className="space-y-2">
                      <div className="relative">
                        <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-txt-4" />
                        <input
                          type="text"
                          placeholder={t("trendPage.searchPlaceholder")}
                          className="w-full rounded-sm pl-8 pr-8 py-1.5 bg-ink-300 border border-border text-xs text-txt-1 placeholder:text-txt-4 focus:outline-none focus:border-primary-400"
                          value={search}
                          onChange={(e) => handleSearchChange(e.target.value)}
                        />
                        {search && (
                          <button
                            onClick={resetFilters}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-txt-4 hover:text-txt-2"
                            title={t("trendPage.clearSearch")}
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <select
                          value={selectedSmer}
                          onChange={(e) => handleFilterChange(() => setSelectedSmer(e.target.value))}
                          className="flex-1 rounded-sm px-2 py-1.5 bg-ink-300 border border-border text-[11px] text-txt-2"
                        >
                          <option value="">{t("trendPage.allMajors")}</option>
                          {smerOptions.map((s) => (<option key={s} value={s}>{s}</option>))}
                        </select>
                        <select
                          value={selectedYear}
                          onChange={(e) => handleFilterChange(() => setSelectedYear(e.target.value))}
                          className="flex-1 rounded-sm px-2 py-1.5 bg-ink-300 border border-border text-[11px] text-txt-2"
                        >
                          <option value="">{t("trendPage.allYears")}</option>
                          {yearOptions.map((y) => (<option key={y} value={y}>{y}</option>))}
                        </select>
                      </div>

                      <select
                        value={selectedSubjectForStudentFilter ?? ""}
                        onChange={(e) =>
                          handleFilterChange(() =>
                            setSelectedSubjectForStudentFilter(e.target.value ? Number(e.target.value) : null)
                          )
                        }
                        className="w-full rounded-sm px-2 py-1.5 bg-ink-300 border border-border text-[11px] text-txt-2"
                      >
                        <option value="">{t("trendPage.allSubjects")}</option>
                        {subjectOptions.map((sub) => (<option key={sub.id} value={sub.id}>{sub.name} {sub.academicYear}</option>))}
                      </select>
                    </div>

                    {isSubjectFilterLoading && (
                      <div className="kicker text-txt-4">{t("trendPage.loadingSubject")}</div>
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
                      <div className="rounded-md border border-border bg-ink-300 p-3">
                        <div className="flex items-center gap-2.5">
                          <UserInitialsAvatar firstName={selectedStudent.firstName} lastName={selectedStudent.lastName} size="md" />
                          <div className="min-w-0">
                            <div className="font-display text-sm font-semibold text-txt-1 truncate">
                              {selectedStudent.firstName} {selectedStudent.lastName}
                            </div>
                            <div className="text-[11px] font-medium text-primary-300 mt-0.5">
                              {selectedStudent.smer} {selectedStudent.indexNumber}/{selectedStudent.enrollmentYear}
                            </div>
                            <div className="text-txt-4 truncate text-xs">{selectedStudent.email}</div>
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-1 kicker text-txt-4">
                          <Book size={11} />
                          <span>{t("trendPage.subjectsCount", { count: subjects.length })}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2">
                {!selectedStudent && !loadingStudents && (
                  <div className="rounded-lg border border-border bg-ink-200 flex flex-col items-center justify-center py-16 text-txt-4">
                    <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-tint-lavender text-primary-300"><User size={22} /></span>
                    <p className="text-sm text-txt-3">{t("trendPage.selectStudent")}</p>
                    <p className="kicker mt-1 text-txt-4 text-center">{t("trendPage.selectStudentHint")}</p>
                  </div>
                )}

                {selectedStudent && loadingSubjects && (
                  <div className="rounded-lg border border-border bg-ink-200 flex flex-col items-center justify-center py-12 text-txt-4">
                    <div className="w-5 h-5 rounded-full border-2 border-primary-400 border-t-transparent animate-spin mb-2" />
                    <span className="kicker text-txt-4">{t("trendPage.loadingSubjects")}</span>
                  </div>
                )}

                {selectedStudent && !loadingSubjects && subjects.length === 0 && (
                  <div className="rounded-lg border border-border bg-ink-200 flex flex-col items-center justify-center py-12 text-txt-4">
                    <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-tint-lavender text-primary-300"><Book size={20} /></span>
                    <span className="text-sm text-txt-3">{t("trendPage.noSubjects")}</span>
                  </div>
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
    </Layout>
  );
}

