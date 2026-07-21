import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { DashboardHero, SectionHeader } from "../../features/dashboard";
import { Skeleton } from "@tapizlabs/ui";
import { adminService, useUniversities } from "../../features/admin";
import { MaintenanceCard } from "../../features/dashboard";
import { University as UniversityIcon, Faculty, Layers, Grid, Users, UserCheck, CheckSquare, ArrowRight } from "@tapizlabs/ui";
import { AppInfoCard } from "../../features/dashboard";
import { StatusBar } from "../../features/dashboard";
import { AdminKpiCard } from "../../features/admin/components";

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

  const isLoading = loadingUnivs || loadingAssistants || loadingStudents || loadingManagers;

  const SECTIONS = [
    { label: t("admin.modules.universities"), to: "/super-admin/universities", desc: t("admin.modules.universitiesDesc"), icon: <UniversityIcon size={18} />, accent: "bg-primary-300" },
    { label: t("admin.modules.faculties"),    to: "/super-admin/faculties",    desc: t("admin.modules.facultiesDesc"),    icon: <Faculty size={18} />,        accent: "bg-primary-300" },
    { label: t("admin.modules.departments"),  to: "/super-admin/departments",  desc: t("admin.modules.departmentsDesc"),  icon: <Grid size={18} />,      accent: "bg-primary-300" },
    { label: t("admin.modules.assistants"),   to: "/super-admin/assistants",   desc: t("admin.modules.assistantsDesc"),   icon: <Users size={18} />,     accent: "bg-signal-400" },
    { label: t("admin.modules.students"),     to: "/super-admin/students",     desc: t("admin.modules.studentsDesc"),     icon: <UserCheck size={18} />, accent: "bg-signal-400" },
    { label: t("admin.modules.managers"),     to: "/super-admin/managers",     desc: t("admin.modules.managersDesc"),     icon: <CheckSquare size={18} />, accent: "bg-signal-400" },
  ];

  const activeUnivs = universities.filter((u) => u.isActive !== false).length;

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

        <div className="flex flex-col gap-8">

          {/* 00 · Status sistema */}
          <section>
            <SectionHeader num="00" title={t("admin.sections.system")} />
            <div className="flex flex-col gap-3">
              <StatusBar />
              <MaintenanceCard userId={user?.sub ?? 0} />
            </div>
          </section>

          {/* 01 · KPI section */}
          <section>
            <SectionHeader num="01" title={t("admin.sections.stats")} />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {isLoading ? (
                <>
                  {[
                    { label: t("admin.kpi.universities"), icon: <Layers size={14} /> },
                    { label: t("admin.kpi.assistants"), icon: <Users size={14} /> },
                    { label: t("admin.kpi.students"), icon: <UserCheck size={14} /> },
                    { label: t("admin.kpi.managers"), icon: <CheckSquare size={14} /> },
                  ].map(({ label, icon }) => (
                    <div key={label} className="flex flex-col gap-1.5 rounded-xl border border-border/70 bg-ink-200 p-5 shadow-sm">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-primary-300">{icon}</span>
                        <div className=" text-[11px] font-semibold text-txt-3">{label}</div>
                      </div>
                      <Skeleton className="h-8 w-16 mt-1" />
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <AdminKpiCard label={t("admin.kpi.universities")} value={String(universities.length)} sub={activeUnivs > 0 ? `${activeUnivs} ${t("admin.kpi.active")}` : undefined} icon={<Layers size={14} />} />
                  <AdminKpiCard label={t("admin.kpi.assistants")} value={assistantsPage?.total != null ? String(assistantsPage.total) : "-"} sub={t("admin.kpi.registered")} icon={<Users size={14} />} />
                  <AdminKpiCard label={t("admin.kpi.students")} value={studentsPage?.total != null ? String(studentsPage.total) : "-"} sub={t("admin.kpi.registered")} icon={<UserCheck size={14} />} />
                  <AdminKpiCard label={t("admin.kpi.managers")} value={String(managers.length)} sub={t("admin.kpi.facultyManagers")} icon={<CheckSquare size={14} />} />
                </>
              )}
            </div>
          </section>

          {/* Module quick nav */}
          <section>
            <SectionHeader num="02" title={t("admin.sections.modules")} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="group relative flex items-center gap-3.5 rounded-xl border border-border/70 bg-ink-200 px-5 py-4.5 shadow-sm transition-colors hover:border-primary-300/25 hover:bg-ink-300 no-underline"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-0.75 ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-ink-300 text-primary-300">
                    {icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-semibold text-sm text-txt-1">{label}</span>
                    <span className="block mt-0.5 text-[11px] font-semibold text-txt-3 truncate">{desc}</span>
                  </span>
                  <span className="ml-auto text-txt-4 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all">
                    <ArrowRight size={16} />
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {/* 03 · O aplikaciji */}
          <section>
            <SectionHeader num="03" title={t("admin.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
  );
}



