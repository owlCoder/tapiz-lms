import { useNamespace } from "../../i18n/useNamespace";
import { lazy, Suspense, useMemo, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import "../../lib/chartSetup";
import { SubjectSelector } from "../../shared/components/ui/forms/SubjectSelector";
import { getPrimaryColor } from "../../utils/attendance";
import { useMyAttendance, useStudentSessions } from "../../features/attendance";
import { useEnrolledSubjects } from "../../features/subjects";
import { Clipboard, Layers, CheckSquare, Book, FileUpload, Calendar, FileText, Users, GraduationCap, ChevronRight, Home, InfoBanner, Button, RefreshCw } from "@tapizlabs/ui";
import type { SessionType } from "../../constants/SessionTypes";
import { usePlan } from "../../features/plan";
import { PostList } from "../../features/posts/components";
import { StudentFormsView } from "../../features/forms";
import { StudentMaterialView } from "../../features/materials/components";
import { StudentQuizViewSkeleton } from "../../features/knowledge/components/theoretical/quizzes/student-quiz-view/StudentQuizViewSkeleton";
import { StudentPracticalViewLoading } from "../../features/knowledge/components/practical/student-practical-view/StudentPracticalViewLoading";
import { StudentOfficeHoursPanel } from "../../features/officeHours";
import { StudentExamsPanel } from "../../features/exams";
import { MyTeamPanel } from "../../features/teams";
import { StudentSyllabusPanel } from "../../features/syllabus";
import { StudentDashboardLoading } from "./dashboard/StudentDashboardLoading";
import { DashboardBento } from "./dashboard/DashboardBento";
import { DashboardTabs } from "./dashboard/DashboardTabs";
import type { DashboardTab } from "./dashboard/DashboardTabs";
import { AttendanceByTypePanel } from "./dashboard/AttendanceByTypePanel";
import type { PerTypeData } from "./dashboard/types";
import { notificationTargetFocus } from "../../models/notifications/notificationTarget";
import { agendaDashboardFocus } from "../../features/agenda";
import { buildStudentAttendanceByType, overallAttendancePercent } from "./dashboard/studentDashboardAttendance";

// Loaded when their tab is opened: they carry KaTeX and the rich text editor, which the home page
// itself never needs.
const StudentQuizView = lazy(() =>
  import("../../features/knowledge/components/theoretical/quizzes/StudentQuizView").then((m) => ({ default: m.StudentQuizView })),
);
const StudentPracticalView = lazy(() =>
  import("../../features/knowledge/components/practical/StudentPracticalView").then((m) => ({ default: m.StudentPracticalView })),
);

export default function StudentSubjectView() {
  const { t } = useNamespace("dashboard");
  const { hasFeature } = usePlan();
  const [searchParams, setSearchParams] = useSearchParams();
  const notificationFocus = useMemo(() => notificationTargetFocus(searchParams), [searchParams]);
  const agendaFocus = useMemo(() => agendaDashboardFocus(searchParams), [searchParams]);
  const agendaEntityId = (key: "activityId" | "formId" | "officeHoursSlotId" | "examId") => {
    const value = Number(searchParams.get(key));
    return Number.isSafeInteger(value) && value > 0 ? value : undefined;
  };
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<SessionType | null>(null);

  const { data: enrolledSubjects = [] } = useEnrolledSubjects();
  const requestedSubject = notificationFocus?.subjectId ?? agendaFocus?.subjectId ?? Number(searchParams.get("subjectId"));
  const focusedSubjectId = Number.isSafeInteger(requestedSubject) && requestedSubject > 0 && enrolledSubjects.some((subject) => subject.id === requestedSubject)
    ? requestedSubject
    : null;
  const requestedContentTab = notificationFocus?.type === "assignment" ? "practical"
    : notificationFocus?.type === "office_hour" ? "officeHours"
      : notificationFocus?.type === "exam" ? "exams"
        : agendaFocus?.tab ?? searchParams.get("tab");
  const focusedContentTab = ["attendance", "announcements", "materials", "quizzes", "practical", "forms", "exams", "officeHours", "team", "syllabus"].includes(requestedContentTab ?? "") ? requestedContentTab : null;
  const effectiveSubjectId = focusedSubjectId ?? subjectId;
  const effectiveContentTab = focusedContentTab;
  const selectedSubject = enrolledSubjects.find((subject) => subject.id === effectiveSubjectId) ?? null;
  const { data: attendanceData, isLoading: loading, isError: attendanceError, refetch: refetchAttendance } = useMyAttendance(effectiveSubjectId);
  const { data: allSessions = [], isLoading: sessionsLoading, isError: sessionsError, refetch: refetchSessions } = useStudentSessions(effectiveSubjectId);

  const allAttendances = useMemo(() => attendanceData?.attendances ?? [], [attendanceData]);

  const p700 = useMemo(() => getPrimaryColor(700), []);

  const perTypeDataList = useMemo<PerTypeData[]>(
    () => buildStudentAttendanceByType(allAttendances, allSessions, selectedSubject, p700, t),
    [allAttendances, allSessions, selectedSubject, p700, t],
  );

  const overallAttendancePct = useMemo(() => {
    return overallAttendancePercent(perTypeDataList);
  }, [perTypeDataList]);

  const resolvedTab = useMemo(() => {
    if (perTypeDataList.length === 0) {
      return null;
    }
    if (activeTab && perTypeDataList.some((data) => data.type === activeTab)) {
      return activeTab;
    }
    return perTypeDataList[0].type;
  }, [perTypeDataList, activeTab]);

  const activeData = perTypeDataList.find((d) => d.type === resolvedTab) ?? null;

  const handleSubjectChange = useCallback((id: number) => {
    setSubjectId(id);
    setActiveTab(null);
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("subjectId", String(id));
      for (const key of ["activityId", "formId", "officeHoursSlotId", "examId"]) next.delete(key);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const handleContentChange = (tab: string) => {
    setSearchParams({ ...(effectiveSubjectId ? { subjectId: String(effectiveSubjectId) } : {}), tab }, { replace: true });
  };

  const hasPosts = hasFeature("posts");
  const hasMaterials = hasFeature("materials");
  const hasQuizzes = hasFeature("quizzes");
  const hasForms = hasFeature("forms");
  const hasPractical = hasFeature("practical_activities");

  // ── Content tabs (replace the old vertical stack of sections) ──────────────
  type TabDescriptor = { id: string; enabled: boolean; label: string; icon: React.ReactNode; render: () => React.ReactNode };
  const tabDescriptors: TabDescriptor[] = [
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
      render: () => <div className="p-3 sm:p-4.5"><Suspense fallback={<StudentQuizViewSkeleton />}><StudentQuizView key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></Suspense></div>,
    },
    {
      id: "practical", enabled: hasPractical, icon: <FileUpload size={14} />,
      label: t("student.sections.practical"),
      render: () => <div className="p-3 sm:p-4.5"><Suspense fallback={<StudentPracticalViewLoading />}><StudentPracticalView key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialActivityId={notificationFocus?.type === "assignment" ? notificationFocus.id : agendaEntityId("activityId")} /></Suspense></div>,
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

  const overview = () => {
    if (loading || sessionsLoading) return <StudentDashboardLoading />;
    if (attendanceError || sessionsError) return (
      <div className="space-y-3" role="alert">
        <InfoBanner variant="warn" text={t("student.attendance.loadError")} />
        <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => { void refetchAttendance(); void refetchSessions(); }}>
          {t("student.attendance.retry")}
        </Button>
      </div>
    );
    if (!effectiveSubjectId) return null;
    return (
      <div className="flex flex-col gap-3.5">
        <DashboardBento attendancePct={overallAttendancePct} perTypeDataList={perTypeDataList} />
        {tabItems.length > 0 && (
          <DashboardTabs
            items={tabItems}
            activeId={activeContent}
            onChange={handleContentChange}
            label={t("student.sections.overview")}
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      <nav aria-label={t("studentHome.breadcrumb")} className="flex items-center gap-1.5 text-xs font-semibold text-txt-3">
        <Link to="/dashboard" className="inline-flex min-h-6 items-center gap-1.5 hover:text-txt-1">
          <Home size={13} aria-hidden />
          {t("studentHome.overview")}
        </Link>
        <ChevronRight size={13} aria-hidden />
        <span aria-current="page" className="truncate text-txt-1">{selectedSubject?.name ?? "…"}</span>
      </nav>
      <h1 className="sr-only">{selectedSubject?.name ?? t("student.sections.subject")}</h1>
      <SubjectSelector value={effectiveSubjectId} onChange={handleSubjectChange} role="student" className="w-full" />
      <section aria-label={t("student.sections.overview")}>{overview()}</section>
    </div>
  );
}
