import { useNamespace } from "../../i18n/useNamespace";
import { useMemo, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../features/auth";
import "../../lib/chartSetup";
import { SubjectSelector } from "../../shared/components/ui/forms/SubjectSelector";
import { getPrimaryColor, buildChartData, computeStats } from "../../utils/attendance";
import type { Subject } from "../../shared/models/Subject";
import { useMyAttendance, useStudentSessions } from "../../features/attendance";
import { useStudentMe } from "../../features/students";
import { SelfEnrollmentPanel, useEnrolledSubjects } from "../../features/subjects";
import { Clipboard, Layers, CheckSquare, Book, FileUpload, Calendar, FileText, Users, GraduationCap, UserPlus, ChevronDown } from "@tapizlabs/ui";
import { AppInfoCard } from "../../features/dashboard";
import type { SessionType } from "../../constants/SessionTypes";
import { ALL_SESSION_TYPES } from "../../constants/SessionTypes";
import { usePlan } from "../../features/plan";
import { PostList } from "../../features/posts/components";
import { StudentFormsView } from "../../features/forms";
import { StudentMaterialView } from "../../features/materials/components";
import { StudentQuizView } from "../../features/knowledge";
import { StudentPracticalView } from "../../features/knowledge";
import { SectionHeader } from "./dashboard/SectionHeader";
import { StudentOfficeHoursPanel } from "../../features/officeHours";
import { StudentExamsPanel } from "../../features/exams";
import { MyTeamPanel } from "../../features/teams";
import { StudentSyllabusPanel } from "../../features/syllabus";
import { StudentDashboardHero } from "./dashboard/StudentDashboardHero";
import { StudentDashboardLoading } from "./dashboard/StudentDashboardLoading";
import { DashboardBento } from "./dashboard/DashboardBento";
import { DashboardTabs } from "./dashboard/DashboardTabs";
import type { DashboardTab } from "./dashboard/DashboardTabs";
import { AttendanceByTypePanel } from "./dashboard/AttendanceByTypePanel";
import type { PerTypeData } from "./dashboard/types";
import { notificationTargetFocus } from "../../models/notifications/notificationTarget";
import { agendaDashboardFocus } from "../../features/agenda";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export default function StudentDashboard() {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const { hasFeature } = usePlan();
  const [searchParams] = useSearchParams();
  const notificationFocus = useMemo(() => notificationTargetFocus(searchParams), [searchParams]);
  const agendaFocus = useMemo(() => agendaDashboardFocus(searchParams), [searchParams]);
  const agendaEntityId = (key: "activityId" | "formId" | "officeHoursSlotId" | "examId") => {
    const value = Number(searchParams.get(key));
    return Number.isSafeInteger(value) && value > 0 ? value : undefined;
  };
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<SessionType | null>(null);
  const [activeContentTab, setActiveContentTab] = useState<string | null>(null);
  const [enrollmentOpen, setEnrollmentOpen] = useState(false);
  const [enrollmentMounted, setEnrollmentMounted] = useState(false);
  const now = useMemo(() => new Date(), []);

  const { data: enrolledSubjects = [] } = useEnrolledSubjects();
  const requestedSubject = notificationFocus?.subjectId ?? agendaFocus?.subjectId ?? Number(searchParams.get("subjectId"));
  const focusedSubjectId = Number.isSafeInteger(requestedSubject) && requestedSubject > 0 && enrolledSubjects.some((subject) => subject.id === requestedSubject)
    ? requestedSubject
    : null;
  const requestedContentTab = notificationFocus?.type === "assignment" ? "practical"
    : notificationFocus?.type === "office_hour" ? "officeHours"
      : notificationFocus?.type === "exam" ? "exams"
        : agendaFocus?.tab ?? searchParams.get("tab");
  const focusedContentTab = ["practical", "forms", "exams", "officeHours"].includes(requestedContentTab ?? "") ? requestedContentTab : null;
  const effectiveSubjectId = focusedSubjectId ?? subjectId;
  const effectiveContentTab = focusedContentTab ?? activeContentTab;
  const { data: profile } = useStudentMe();
  const { data: attendanceData, isLoading: loading } = useMyAttendance(effectiveSubjectId);
  const { data: allSessions = [] } = useStudentSessions(effectiveSubjectId);

  const allAttendances = useMemo(() => attendanceData?.attendances ?? [], [attendanceData]);

  const availableSessionTypes = useMemo(
    () => new Set(allSessions.map((s) => s.sessionType as SessionType)),
    [allSessions],
  );

  const totalSessionsByType = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of allSessions) {
      map[s.sessionType] = (map[s.sessionType] ?? 0) + 1;
    }
    return map;
  }, [allSessions]);

  const p700 = useMemo(() => getPrimaryColor(700), []);

  const perTypeDataList = useMemo<PerTypeData[]>(
    () =>
      ALL_SESSION_TYPES
        .filter((type) => availableSessionTypes.has(type))
        .map((type) => {
          const attendances = allAttendances.filter((a) => a.session.sessionType === type);
          const totalSessions = totalSessionsByType[type] ?? 0;
          const {
            attended,
            pct,
            missing,
            absenceThreshold,
            remainingAbsences,
            meetsRequirement,
            streak,
            examEligibility,
          } = computeStats(attendances, totalSessions, selectedSubject, type);
          const { doughnut: doughnutData } = buildChartData(attendances, totalSessions, p700, [
            t("student.kpi.present"),
            t("student.kpi.absent"),
          ]);

          return {
            type,
            attendances,
            totalSessions,
            attended,
            pct,
            missing,
            absenceThreshold,
            remainingAbsences,
            meetsRequirement,
            streak,
            doughnutData,
            examEligibility,
          };
        }),
    [allAttendances, availableSessionTypes, totalSessionsByType, selectedSubject, p700, t],
  );

  const overallAttendancePct = useMemo(() => {
    const totalAttended = perTypeDataList.reduce((s, d) => s + d.attended, 0);
    const totalSessions = perTypeDataList.reduce((s, d) => s + d.totalSessions, 0);
    if (totalSessions === 0) {
      return null;
    }
    return Math.round((totalAttended / totalSessions) * 100);
  }, [perTypeDataList]);

  const resolvedTab = useMemo(() => {
    if (perTypeDataList.length === 0) {
      return null;
    }
    if (activeTab && availableSessionTypes.has(activeTab)) {
      return activeTab;
    }
    return perTypeDataList[0].type;
  }, [perTypeDataList, activeTab, availableSessionTypes]);

  const activeData = perTypeDataList.find((d) => d.type === resolvedTab) ?? null;

  const handleSubjectChange = useCallback((id: number) => {
    setSubjectId(id);
    setActiveTab(null);
  }, []);

  const dayName = t(`greetings.days.${now.getDay()}`);
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const greeting = now.getHours() >= 6 && now.getHours() < 12
    ? t("greetings.morning")
    : now.getHours() < 20
      ? t("greetings.afternoon")
      : t("greetings.evening");

  const hasPosts = hasFeature("posts");
  const hasMaterials = hasFeature("materials");
  const hasQuizzes = hasFeature("quizzes");
  const hasForms = hasFeature("forms");
  const hasPractical = hasFeature("practical_activities");

  // ── Content tabs (replace the old vertical stack of sections) ──────────────
  type TabDescriptor = { id: string; enabled: boolean; label: string; icon: React.ReactNode; render: () => React.ReactNode };
  const tabDescriptors: TabDescriptor[] = [
    {
      id: "announcements", enabled: hasPosts, icon: <Clipboard size={14} />,
      label: t("student.sections.announcements"),
      render: () => <div className="p-3 sm:p-4.5"><PostList key={effectiveSubjectId} subjectId={effectiveSubjectId!} isAssistant={false} /></div>,
    },
    {
      id: "materials", enabled: hasMaterials, icon: <Layers size={14} />,
      label: t("student.sections.materials"),
      render: () => <div className="p-3 sm:p-4.5"><StudentMaterialView key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "quizzes", enabled: hasQuizzes, icon: <CheckSquare size={14} />,
      label: t("student.sections.quizzes"),
      render: () => <div className="p-3 sm:p-4.5"><StudentQuizView key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "practical", enabled: hasPractical, icon: <FileUpload size={14} />,
      label: t("student.sections.practical"),
      render: () => <div className="p-3 sm:p-4.5"><StudentPracticalView key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialActivityId={notificationFocus?.type === "assignment" ? notificationFocus.id : agendaEntityId("activityId")} /></div>,
    },
    {
      id: "forms", enabled: hasForms, icon: <FileText size={14} />,
      label: t("student.sections.forms"),
      render: () => <div className="p-3 sm:p-4.5"><StudentFormsView key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialFormId={agendaEntityId("formId")} /></div>,
    },
    {
      id: "officeHours", enabled: true, icon: <Book size={14} />,
      label: t("student.sections.officeHours"),
      render: () => <div className="p-3 sm:p-4.5"><StudentOfficeHoursPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialSlotId={notificationFocus?.type === "office_hour" ? notificationFocus.id : agendaEntityId("officeHoursSlotId")} /></div>,
    },
    {
      id: "exams", enabled: true, icon: <GraduationCap size={14} />,
      label: t("student.sections.exams"),
      render: () => <div className="p-3 sm:p-4.5"><StudentExamsPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialTermId={notificationFocus?.type === "exam" ? notificationFocus.id : agendaEntityId("examId")} /></div>,
    },
    {
      id: "team", enabled: true, icon: <Users size={14} />,
      label: t("student.sections.team"),
      render: () => <div className="p-3 sm:p-4.5"><MyTeamPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "syllabus", enabled: true, icon: <Book size={14} />,
      label: t("student.sections.syllabus"),
      render: () => <div className="p-3 sm:p-4.5"><StudentSyllabusPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "attendance", enabled: true, icon: <Calendar size={14} />,
      label: t("student.sections.attendanceByType"),
      render: () => (
        <AttendanceByTypePanel
          perTypeDataList={perTypeDataList}
          resolvedTab={resolvedTab}
          activeData={activeData}
          onTabChange={setActiveTab}
        />
      ),
    },
  ];

  const enabledTabs = tabDescriptors.filter((d) => d.enabled);
  const activeContent =
    effectiveContentTab && enabledTabs.some((d) => d.id === effectiveContentTab)
      ? effectiveContentTab
      : enabledTabs[0]?.id ?? "";

  // Only the active tab's content is rendered, so child queries (posts, materials, …) stay lazy.
  const tabItems: DashboardTab[] = enabledTabs.map((d) => ({
    id: d.id,
    label: d.label,
    icon: d.icon,
    content: d.id === activeContent ? d.render() : null,
  }));

  return (
      <div className="flex flex-col gap-8 pb-4">
        <StudentDashboardHero
          dayName={dayName}
          dateStr={dateStr}
          timeStr={timeStr}
          greeting={greeting}
          firstName={profile?.firstName ?? "studente"}
          enrolledSubjectsCount={enrolledSubjects.length}
          overallAttendancePct={overallAttendancePct}
          hasSelectedSubject={Boolean(effectiveSubjectId)}
          enrollmentLabel={t("student.blocks.enrollment")}
          attendanceLabel={t("student.blocks.attendance")}
          forSubjectLabel={t("student.blocks.forSubject")}
          facultyLogoUrl={user?.facultyLogoUrl}
          facultyName={user?.facultyName}
          facultyShortName={user?.facultyShortName}
          universityName={user?.universityName}
          universityShortName={user?.universityShortName}
        />

        <div className="flex flex-col gap-8">
          <section aria-labelledby="student-subject-heading">
            <SectionHeader id="student-subject-heading" title={t("student.sections.subject")} />
            <div className="overflow-hidden rounded-xl border border-border/70 bg-ink-200 shadow-sm">
              <div className="p-3 sm:p-4">
                <SubjectSelector
                  value={effectiveSubjectId}
                  onChange={handleSubjectChange}
                  onSubjectChange={setSelectedSubject}
                  role="student"
                  className="w-full"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setEnrollmentMounted(true);
                  setEnrollmentOpen((open) => !open);
                }}
                aria-expanded={enrollmentOpen}
                className="flex w-full items-center justify-between gap-4 border-t border-border bg-ink-300/35 px-4 py-3 text-left transition-colors hover:bg-ink-300/70"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary-300/20 bg-primary-300/10 text-primary-300">
                    <UserPlus size={16} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-txt-1">{t("student.sections.enrollment")}</span>
                    <span className="block text-xs text-txt-4">{t("student.blocks.enrollment")} · {enrolledSubjects.length}</span>
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  className={`shrink-0 text-txt-3 transition-transform duration-200 ${enrollmentOpen ? "rotate-180" : ""}`}
                />
              </button>

              <div
                aria-hidden={!enrollmentOpen}
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                  enrollmentOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  {enrollmentMounted ? (
                    <div className="border-t border-border/70 bg-ink-100/60 p-3 sm:p-4">
                      <SelfEnrollmentPanel />
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </section>

          {loading && <StudentDashboardLoading />}

          {effectiveSubjectId && !loading && (
            <section aria-labelledby="student-overview-heading">
              <SectionHeader id="student-overview-heading" title={t("student.sections.overview")} />
              <div className="flex flex-col gap-4">
                <DashboardBento
                  subject={selectedSubject}
                  attendancePct={overallAttendancePct}
                  perTypeDataList={perTypeDataList}
                />
                {tabItems.length > 0 && (
                  <DashboardTabs
                    items={tabItems}
                    activeId={activeContent}
                    onChange={setActiveContentTab}
                    label={t("student.sections.overview")}
                  />
                )}
              </div>
            </section>
          )}

          <section aria-labelledby="student-about-heading">
            <SectionHeader id="student-about-heading" title={t("student.sections.about")} />
            <AppInfoCard />
          </section>
        </div>
      </div>
  );
}
