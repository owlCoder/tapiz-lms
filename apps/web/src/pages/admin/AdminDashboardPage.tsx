import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { DashboardHero } from "../../features/dashboard";
import { adminService, useUniversities } from "../../features/admin";
import { MaintenanceCard } from "../../features/dashboard";
import { University as UniversityIcon, Faculty, Layers, Grid, Users, UserCheck, CheckSquare } from "@tapizlabs/ui";
import { DashboardSections, ShortcutCards, useDashboardCustomization, type DashboardSectionDef, type DashboardShortcut } from "../../features/personalization";
import { AppInfoCard } from "../../features/dashboard";
import { StatusBar } from "../../features/dashboard";
import { adminRoutes } from "../../app/routing/routeCatalog";

interface PageResult { total: number; }

export default function AdminDashboardPage() {
  const { t } = useTranslation("dashboard");
  const { user } = useAuth();
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: universities = [], isLoading: loadingUnivs } = useUniversities();

  const { data: assistantsPage, isLoading: loadingAssistants } = useQuery<PageResult>({
    queryKey: ["admin", "assistants", 1, ""],
    queryFn: () => adminService.getAssistants(1, 1, "").then((r) => r.data),
  });

  const { data: studentsPage, isLoading: loadingStudents } = useQuery<PageResult>({
    queryKey: ["admin", "students", 1, ""],
    queryFn: () => adminService.getStudents(1, 1, "").then((r) => r.data),
  });

  const { data: managers = [], isLoading: loadingManagers } = useQuery<unknown[]>({
    queryKey: ["admin", "faculty-managers"],
    queryFn: () => adminService.getFacultyManagers().then((r) => r.data),
  });


  const defaultShortcuts: DashboardShortcut[] = [
    { id: "universities", label: t("admin.modules.universities"), to: adminRoutes.institutions, meta: t("admin.modules.universitiesDesc"), icon: <UniversityIcon size={18} /> },
    { id: "faculties",    label: t("admin.modules.faculties"),    to: adminRoutes.institutions, meta: t("admin.modules.facultiesDesc"),    icon: <Faculty size={18} /> },
    { id: "departments",  label: t("admin.modules.departments"),  to: adminRoutes.institutions, meta: t("admin.modules.departmentsDesc"),  icon: <Grid size={18} /> },
    { id: adminRoutes.assistants, label: t("admin.modules.assistants"), to: adminRoutes.assistants, meta: t("admin.modules.assistantsDesc"), icon: <Users size={18} /> },
    { id: adminRoutes.students,   label: t("admin.modules.students"),   to: adminRoutes.students,   meta: t("admin.modules.studentsDesc"),   icon: <UserCheck size={18} /> },
    { id: adminRoutes.managers,   label: t("admin.modules.managers"),   to: adminRoutes.managers,   meta: t("admin.modules.managersDesc"),   icon: <CheckSquare size={18} /> },
  ];

  const sections: DashboardSectionDef[] = [
    {
      id: "system",
      title: t("admin.sections.system"),
      render: () => (
        <div className="flex flex-col gap-3">
          <StatusBar />
          <MaintenanceCard />
        </div>
      ),
    },
    {
      id: "modules",
      title: t("admin.sections.modules"),
      render: () => (dash.shortcuts.length > 0 ? <ShortcutCards shortcuts={dash.shortcuts} /> : null),
    },
    { id: "about", title: t("admin.sections.about"), render: () => <AppInfoCard live /> },
  ];
  const dash = useDashboardCustomization({
    id: "super_admin",
    sections,
    defaultShortcuts,
    maxShortcuts: 9,
    homeRoute: adminRoutes.home,
  });

  return (
      <div className="flex flex-col gap-8 pb-4">
        <DashboardHero
          now={now}
          firstName={user?.firstName ?? "Admin"}
          roleLabel={t("admin.label")}
          description={t("admin.description")}
          metrics={[
            { label: t("admin.kpi.universities"), value: loadingUnivs ? "-" : universities.length, icon: <Layers size={15} /> },
            { label: t("admin.kpi.assistants"), value: loadingAssistants ? "-" : assistantsPage?.total ?? "-", icon: <Users size={15} /> },
            { label: t("admin.kpi.students"), value: loadingStudents ? "-" : studentsPage?.total ?? "-", icon: <UserCheck size={15} /> },
            { label: t("admin.kpi.managers"), value: loadingManagers ? "-" : managers.length, icon: <CheckSquare size={15} /> },
          ]}
        />

        <DashboardSections customization={dash} />
      </div>
  );
}

