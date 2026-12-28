import { useNamespace } from "../../i18n/useNamespace";
import { lazy, Suspense, useMemo, useState, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { SubjectSelector } from "../../shared/components/ui/forms/SubjectSelector";
import { useMyAttendance, useStudentSessions } from "../../features/attendance";
import { useEnrolledSubjects } from "../../features/subjects";
import { Clipboard, Layers, CheckSquare, Book, FileUpload, Calendar, Clock, FileText, Users, GraduationCap, ChevronLeft, InfoBanner, Button, RefreshCw } from "@tapizlabs/ui";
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
import { SubjectHeader } from "./dashboard/SubjectHeader";
import { SubjectSections } from "./dashboard/SubjectSections";
import { AttendanceByTypePanel } from "./dashboard/AttendanceByTypePanel";
import type { PerTypeData } from "./dashboard/types";
import { notificationTargetFocus } from "../../models/notifications/notificationTarget";
import { agendaDashboardFocus } from "../../features/agenda";
import { buildStudentAttendanceByType, overallAttendancePercent } from "./dashboard/studentDashboardAttendance";

// Loaded when their section is opened: they carry KaTeX and the rich text editor, which the home page
// itself never needs.
const StudentQuizView = lazy(() =>
  import("../../features/knowledge/components/theoretical/quizzes/StudentQuizView").then((m) => ({ default: m.StudentQuizView })),
);
const StudentPracticalView = lazy(() =>
  import("../../features/knowledge/components/practical/StudentPracticalView").then((m) => ({ default: m.StudentPracticalView })),
);

export default function StudentSubjectView() {
  const { t } = useNamespace("dashboard");
  const [searchParams, setSearchParams] = useSearchParams();
  const notificationFocus = useMemo(() => notificationTargetFocus(searchParams), [searchParams]);
  const agendaFocus = useMemo(() => agendaDashboardFocus(searchParams), [searchParams]);
  const agendaEntityId = (key: "activityId" | "formId" | "officeHoursSlotId" | "examId") => {
    const value = Number(searchParams.get(key));
    return Number.isSafeInteger(value) && value > 0 ? value : undefined;
  };
  const [subjectId, setSubjectId] = useState<number | null>(null);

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
  const selectedSubject = enrolledSubjects.find((subject) => subject.id === effectiveSubjectId) ?? null;
  const { data: attendanceData, isLoading: loading, isError: attendanceError, refetch: refetchAttendance } = useMyAttendance(effectiveSubjectId);
  const { data: allSessions = [], isLoading: sessionsLoading, isError: sessionsError, refetch: refetchSessions } = useStudentSessions(effectiveSubjectId);

  const allAttendances = useMemo(() => attendanceData?.attendances ?? [], [attendanceData]);

  const perTypeDataList = useMemo<PerTypeData[]>(
    () => buildStudentAttendanceByType(allAttendances, allSessions, selectedSubject),
    [allAttendances, allSessions, selectedSubject],
  );

  const overallAttendancePct = useMemo(() => {
    return overallAttendancePercent(perTypeDataList);
  }, [perTypeDataList]);

  const handleSubjectChange = useCallback((id: number) => {
    setSubjectId(id);
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      next.set("subjectId", String(id));
      for (const key of ["activityId", "formId", "officeHoursSlotId", "examId"]) next.delete(key);
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  // ── The parts of a subject, each shown as a page of its own ────────────────
  type Section = { id: string; label: string; icon: React.ReactNode; render: () => React.ReactNode };
  const sections: Section[] = [
    {
      id: "attendance", icon: <Calendar size={16} />,
      label: t("student.sections.attendanceByType"),
      render: () => <AttendanceByTypePanel perTypeDataList={perTypeDataList} />,
    },
    {
      id: "announcements", icon: <Clipboard size={16} />,
      label: t("student.sections.announcements"),
      render: () => <div><PostList key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "materials", icon: <Layers size={16} />,
      label: t("student.sections.materials"),
      render: () => <div><StudentMaterialView key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "quizzes", icon: <CheckSquare size={16} />,
      label: t("student.sections.quizzes"),
      render: () => <div><Suspense fallback={<StudentQuizViewSkeleton />}><StudentQuizView key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></Suspense></div>,
    },
    {
      id: "practical", icon: <FileUpload size={16} />,
      label: t("student.sections.practical"),
      render: () => <div><Suspense fallback={<StudentPracticalViewLoading />}><StudentPracticalView key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialActivityId={notificationFocus?.type === "assignment" ? notificationFocus.id : agendaEntityId("activityId")} /></Suspense></div>,
    },
    {
      id: "forms", icon: <FileText size={16} />,
      label: t("student.sections.forms"),
      render: () => <div><StudentFormsView key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialFormId={agendaEntityId("formId")} /></div>,
    },
    {
      id: "officeHours", icon: <Clock size={16} />,
      label: t("student.sections.officeHours"),
      render: () => <div><StudentOfficeHoursPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialSlotId={notificationFocus?.type === "office_hour" ? notificationFocus.id : agendaEntityId("officeHoursSlotId")} /></div>,
    },
    {
      id: "exams", icon: <GraduationCap size={16} />,
      label: t("student.sections.exams"),
      render: () => <div><StudentExamsPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} initialTermId={notificationFocus?.type === "exam" ? notificationFocus.id : agendaEntityId("examId")} /></div>,
    },
    {
      id: "team", icon: <Users size={16} />,
      label: t("student.sections.team"),
      render: () => <div><MyTeamPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
    {
      id: "syllabus", icon: <Book size={16} />,
      label: t("student.sections.syllabus"),
      render: () => <div><StudentSyllabusPanel key={effectiveSubjectId} subjectId={effectiveSubjectId!} /></div>,
    },
  ];

  // Without a section in the address this is the subject's menu.
  const section = sections.find((item) => item.id === focusedContentTab) ?? null;
  const subjectName = selectedSubject?.name ?? t("student.sections.subject");

  const content = () => {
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
    return section ? section.render() : <SubjectSections subjectId={effectiveSubjectId} sections={sections} label={t("student.sections.overview")} />;
  };

  const ready = !loading && !sessionsLoading && !attendanceError && !sessionsError;

  if (section && effectiveSubjectId) {
    return (
      <div className="flex flex-col gap-3.5 pb-4">
        <Link to={`/dashboard?subjectId=${effectiveSubjectId}`} className="inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold text-txt-3 hover:text-txt-1">
          <ChevronLeft size={16} aria-hidden />
          {subjectName}
        </Link>
        <h1 className="text-xl font-bold tracking-tight text-txt-1 sm:text-2xl">{section.label}</h1>
        <section aria-label={section.label}>{content()}</section>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3.5 pb-4">
      <Link to="/dashboard" className="inline-flex min-h-8 w-fit items-center gap-1 text-sm font-semibold text-txt-3 hover:text-txt-1">
        <ChevronLeft size={16} aria-hidden />
        {t("studentHome.overview")}
      </Link>
      <SubjectHeader
        name={subjectName}
        academicYear={selectedSubject?.academicYear}
        attendancePct={ready ? overallAttendancePct : null}
        perTypeDataList={perTypeDataList}
      />
      <SubjectSelector value={effectiveSubjectId} onChange={handleSubjectChange} role="student" className="w-full" />
      <section aria-label={t("student.sections.overview")}>{content()}</section>
    </div>
  );
}
