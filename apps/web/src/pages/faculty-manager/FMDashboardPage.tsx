import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { DashboardHero } from "../../features/dashboard";
import { DashboardSections, ShortcutCards, useDashboardCustomization, type DashboardSectionDef, type DashboardShortcut } from "../../features/personalization";
import { Book, Grid, UserCheck, Users } from "@tapizlabs/ui";
import { facultyManagerService, FacultyKpiDashboard, FacultyHealthScoreCard, AssistantWorkloadTable, DepartmentComparisonTable } from "../../features/facultyManager";
import { AppInfoCard } from "../../features/dashboard";
import { PlanStatusCard } from "../../features/plan/PlanStatusCard";
import { ActivityTimelinePanel } from "../../features/activityLog";
import { facultyManagerRoutes } from "../../app/routing/routeCatalog";

export default function FMDashboardPage() {
  const { t } = useTranslation("dashboard");
  const { user } = useAuth();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: assistants = [], isLoading: loadingAssistants } = useQuery({
    queryKey: ["fm", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data as unknown[]),
  });

  const { data: students = [], isLoading: loadingStudents } = useQuery({
    queryKey: ["fm", "students"],
    queryFn: () => facultyManagerService.getStudents().then((r) => r.data as unknown[]),
  });

  const { data: departments = [], isLoading: loadingDepts } = useQuery({
    queryKey: ["fm", "departments"],
    queryFn: () => facultyManagerService.getDepartments().then((r) => r.data as unknown[]),
  });


  const defaultShortcuts: DashboardShortcut[] = [
    { id: facultyManagerRoutes.assistants,    label: t("fm.modules.assistants"),    to: facultyManagerRoutes.assistants,    meta: t("fm.modules.assistantsDesc"),    icon: <Users size={18} /> },
    { id: facultyManagerRoutes.students,      label: t("fm.modules.students"),      to: facultyManagerRoutes.students,      meta: t("fm.modules.studentsDesc"),      icon: <UserCheck size={18} /> },
    { id: facultyManagerRoutes.departments,   label: t("fm.modules.departments"),   to: facultyManagerRoutes.departments,   meta: t("fm.modules.departmentsDesc"),   icon: <Grid size={18} /> },
    { id: facultyManagerRoutes.studyPrograms, label: t("fm.modules.studyPrograms"), to: facultyManagerRoutes.studyPrograms, meta: t("fm.modules.studyProgramsDesc"), icon: <Book size={18} /> },
  ];

  const sections: DashboardSectionDef[] = [
    { id: "licenseStatus", title: t("fm.sections.licenseStatus"), render: () => <PlanStatusCard /> },
    {
      id: "modules",
      title: t("fm.sections.modules"),
      render: () => (dash.shortcuts.length > 0 ? <ShortcutCards shortcuts={dash.shortcuts} /> : null),
    },
    { id: "healthScore", title: t("fm.sections.healthScore"), render: () => <FacultyHealthScoreCard /> },
    { id: "subjectAnalytics", title: t("fm.sections.subjectAnalytics"), render: () => <FacultyKpiDashboard /> },
    { id: "assistantWorkload", title: t("fm.sections.assistantWorkload"), render: () => <AssistantWorkloadTable /> },
    { id: "departmentComparison", title: t("fm.sections.departmentComparison"), render: () => <DepartmentComparisonTable /> },
    { id: "activity", title: t("activity.title"), render: () => <ActivityTimelinePanel mode="faculty" /> },
    { id: "about", title: t("fm.sections.about"), render: () => <AppInfoCard /> },
  ];
  const dash = useDashboardCustomization({
    id: "faculty_manager",
    sections,
    defaultShortcuts,
    maxShortcuts: 9,
    homeRoute: facultyManagerRoutes.home,
  });

  const facultyLabel = [user?.facultyShortName, user?.universityShortName].filter(Boolean).join(" · ");

  return (
      <div className="flex flex-col gap-8 pb-4">
        <DashboardHero
          now={now}
          firstName={user?.firstName ?? t("greetings.managerFallback")}
          roleLabel={t("fm.label")}
          description={facultyLabel || undefined}
          metrics={[
            { label: t("fm.kpi.assistants"), value: loadingAssistants ? "-" : assistants.length, icon: <Users size={15} /> },
            { label: t("fm.kpi.students"), value: loadingStudents ? "-" : students.length, icon: <UserCheck size={15} /> },
            { label: t("fm.kpi.departments"), value: loadingDepts ? "-" : departments.length, icon: <Grid size={15} /> },
          ]}
          facultyLogoUrl={user?.facultyLogoUrl}
          facultyName={user?.facultyName}
          universityName={user?.universityName}
        />

        <DashboardSections customization={dash} />
      </div>
  );
}
