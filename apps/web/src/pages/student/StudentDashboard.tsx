import { useNamespace } from "../../i18n/useNamespace";
import { useMemo, useState, useCallback } from "react";
import { useAuth } from "../../features/auth";
import "../../lib/chartSetup";
import { SubjectSelector } from "../../shared/components/ui/forms/SubjectSelector";
import { getPrimaryColor, buildChartData, computeStats } from "../../utils/attendance";
import type { Subject } from "../../shared/models/Subject";
import { useMyAttendance, useStudentSessions } from "../../features/attendance";
import { useStudentMe } from "../../features/students";
import { SelfEnrollmentPanel, useEnrolledSubjects } from "../../features/subjects";
import { Clipboard, Layers, CheckSquare, Book, FileUpload, Calendar, FileText, Users, GraduationCap } from "@tapizlabs/ui";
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

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export default function StudentDashboard() {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const { hasFeature } = usePlan();
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<SessionType | null>(null);
  const [activeContentTab, setActiveContentTab] = useState<string | null>(null);
  const now = useMemo(() => new Date(), []);

  const { data: profile } = useStudentMe();
  const { data: attendanceData, isLoading: loading } = useMyAttendance(subjectId);
  const { data: allSessions = [] } = useStudentSessions(subjectId);
  const { data: enrolledSubjects = [] } = useEnrolledSubjects();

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
      render: () => <div className="p-4.5"><PostList subjectId={subjectId!} isAssistant={false} /></div>,
    },
    {
      id: "materials", enabled: hasMaterials, icon: <Layers size={14} />,
      label: t("student.sections.materials"),
      render: () => <div className="p-4.5"><StudentMaterialView subjectId={subjectId!} /></div>,
    },
    {
      id: "quizzes", enabled: hasQuizzes, icon: <CheckSquare size={14} />,
      label: t("student.sections.quizzes"),
      render: () => <div className="p-4.5"><StudentQuizView subjectId={subjectId!} /></div>,
    },
    {
      id: "practical", enabled: hasPractical, icon: <FileUpload size={14} />,
      label: t("student.sections.practical"),
      render: () => <div className="p-4.5"><StudentPracticalView subjectId={subjectId!} /></div>,
    },
    {
      id: "forms", enabled: hasForms, icon: <FileText size={14} />,
      label: t("student.sections.forms"),
      render: () => <div className="p-4.5"><StudentFormsView subjectId={subjectId!} /></div>,
    },
    {
      id: "officeHours", enabled: true, icon: <Book size={14} />,
      label: t("student.sections.officeHours"),
      render: () => <div className="p-4.5"><StudentOfficeHoursPanel subjectId={subjectId!} /></div>,
    },
    {
      id: "exams", enabled: true, icon: <GraduationCap size={14} />,
      label: t("student.sections.exams"),
      render: () => <div className="p-4.5"><StudentExamsPanel subjectId={subjectId!} /></div>,
    },
    {
      id: "team", enabled: true, icon: <Users size={14} />,
      label: t("student.sections.team"),
      render: () => <div className="p-4.5"><MyTeamPanel subjectId={subjectId!} /></div>,
    },
    {
      id: "syllabus", enabled: true, icon: <Book size={14} />,
      label: t("student.sections.syllabus"),
      render: () => <div className="p-4.5"><StudentSyllabusPanel subjectId={subjectId!} /></div>,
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
    activeContentTab && enabledTabs.some((d) => d.id === activeContentTab)
      ? activeContentTab
      : enabledTabs[0]?.id ?? "";

  // Only the active tab's content is rendered, so child queries (posts, materials, …) stay lazy.
  const tabItems: DashboardTab[] = enabledTabs.map((d) => ({
    id: d.id,
    label: d.label,
    icon: d.icon,
    content: d.id === activeContent ? d.render() : null,
  }));

  return (
      <div className="flex flex-col gap-0">
        <StudentDashboardHero
          dayName={dayName}
          dateStr={dateStr}
          timeStr={timeStr}
          greeting={greeting}
          firstName={profile?.firstName ?? "studente"}
          enrolledSubjectsCount={enrolledSubjects.length}
          overallAttendancePct={overallAttendancePct}
          hasSelectedSubject={Boolean(subjectId)}
          enrollmentLabel={t("student.blocks.enrollment")}
          attendanceLabel={t("student.blocks.attendance")}
          forSubjectLabel={t("student.blocks.forSubject")}
          facultyLogoUrl={user?.facultyLogoUrl}
          facultyName={user?.facultyName}
          facultyShortName={user?.facultyShortName}
          universityName={user?.universityName}
          universityShortName={user?.universityShortName}
        />

        <div className="flex flex-col gap-7 py-7">
          <section>
            <SectionHeader title={t("student.sections.enrollment")} />
            <SelfEnrollmentPanel />
          </section>

          <section>
            <SectionHeader title={t("student.sections.subject")} />
            <SubjectSelector
              value={subjectId}
              onChange={handleSubjectChange}
              onSubjectChange={setSelectedSubject}
              role="student"
              className="w-full pt-2"
            />
          </section>

          {loading && <StudentDashboardLoading />}

          {subjectId && !loading && (
            <section>
              <SectionHeader title={t("student.sections.overview")} />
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
                  />
                )}
              </div>
            </section>
          )}

          <section>
            <SectionHeader title={t("student.sections.about")} />
            <AppInfoCard />
          </section>
        </div>
      </div>
  );
}
