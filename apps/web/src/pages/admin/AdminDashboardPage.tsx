import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { useAuth } from "../../features/auth";
import { SectionHeader } from "../../features/dashboard";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { adminService } from "../../features/admin";
import { MaintenanceCard, AdminDrawer } from "../../features/dashboard";
import { University as UniversityIcon, Faculty, Layers, Grid, Users, UserCheck, CheckSquare } from "../../shared/components/icons";
import { AppInfoCard } from "../../features/dashboard";
import { StatusBar } from "../../features/dashboard";
import { AdminKpiCard } from "../../features/admin/components";

interface University { id: number; name: string; isActive: boolean | null; }
interface PageResult { total: number; }

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function AdminDashboardPage() {
  const { t } = useTranslation("dashboard");
  const { user } = useAuth();
  const [now, setNow] = useState(new Date());
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: universities = [], isLoading: loadingUnivs } = useQuery<University[]>({
    queryKey: ["admin", "universities"],
    queryFn: () => adminService.getUniversities().then((r) => r.data),
  });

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

  const dayName = t(`greetings.days.${now.getDay()}`);
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  const activeUnivs = universities.filter((u) => u.isActive !== false).length;

  return (
    <Layout wide>
      <div className="flex flex-col gap-0">

        {/* Hero */}
        <section className="pb-7 pt-2 border-b border-border">
          <div className="font-mono text-[10.5px] tracking-[.18em] uppercase text-txt-3 flex items-center gap-3 mb-3.5">
            <span className="w-2 h-2 bg-primary-300 shrink-0" />
            <span>{dayName} · {dateStr} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
          </div>
          <h1 className="font-display font-semibold leading-[1.02] tracking-tight" style={{ fontSize: "clamp(32px, 5vw, 52px)" }}>
            {now.getHours() >= 6 && now.getHours() < 12 ? t("greetings.morning") : now.getHours() < 20 ? t("greetings.afternoon") : t("greetings.evening")},{" "}
            <span className="text-primary-300 relative inline-block px-0.5 isolate">
              {user?.firstName ?? "Admin"}
              <span className="absolute left-0 right-0 -bottom-1 h-1.5 bg-signal-400 -z-10" />
            </span>
            <span className="text-signal-400">.</span>
          </h1>
          <div className="flex gap-5 flex-wrap font-mono text-sm text-txt-2 tracking-[.02em] mt-3.5">
            <span className="font-mono text-[10.5px] tracking-[.12em] uppercase text-primary-300">{t("admin.label")}</span>
          </div>
          <p className="font-mono text-[11px] text-txt-4 mt-2">
            {t("admin.description")}
          </p>
        </section>

        <div className="py-7 flex flex-col gap-7">

          {/* 00 · Status sistema */}
          <section>
            <SectionHeader num="00" title={t("admin.sections.system")} />
            <StatusBar onAdminOpen={() => setDrawerOpen(true)} />
            <MaintenanceCard userId={user?.sub ?? 0} />
            <AdminDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} userId={user?.sub ?? 0} />
          </section>

          {/* 01 · KPI section */}
          <section>
            <SectionHeader num="01" title={t("admin.sections.stats")} />
            <div className="grid grid-cols-2 lg:grid-cols-4 border border-border bg-border gap-px">
              {isLoading ? (
                <>
                  {[
                    { label: t("admin.kpi.universities"), icon: <Layers size={14} /> },
                    { label: t("admin.kpi.assistants"), icon: <Users size={14} /> },
                    { label: t("admin.kpi.students"), icon: <UserCheck size={14} /> },
                    { label: t("admin.kpi.managers"), icon: <CheckSquare size={14} /> },
                  ].map(({ label, icon }) => (
                    <div key={label} className="bg-ink-200 p-4.5 flex flex-col gap-1.5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-primary-300">{icon}</span>
                        <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
                      </div>
                      <Skeleton className="h-8 w-16 mt-1" />
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <AdminKpiCard label={t("admin.kpi.universities")} value={String(universities.length)} sub={activeUnivs > 0 ? `${activeUnivs} ${t("admin.kpi.active")}` : undefined} icon={<Layers size={14} />} />
                  <AdminKpiCard label={t("admin.kpi.assistants")} value={assistantsPage?.total != null ? String(assistantsPage.total) : "—"} sub={t("admin.kpi.registered")} icon={<Users size={14} />} />
                  <AdminKpiCard label={t("admin.kpi.students")} value={studentsPage?.total != null ? String(studentsPage.total) : "—"} sub={t("admin.kpi.registered")} icon={<UserCheck size={14} />} />
                  <AdminKpiCard label={t("admin.kpi.managers")} value={String(managers.length)} sub={t("admin.kpi.facultyManagers")} icon={<CheckSquare size={14} />} />
                </>
              )}
            </div>
          </section>

          {/* Module quick nav */}
          <section>
            <SectionHeader num="02" title={t("admin.sections.modules")} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 border border-border bg-border gap-px">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="group flex items-center gap-3.5 p-[18px_20px] bg-ink-200 relative hover:bg-ink-300 transition-colors no-underline"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-0.75 ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <span className="w-9 h-9 bg-ink-300 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
                    {icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-semibold text-sm text-txt-1">{label}</span>
                    <span className="block mt-0.5 font-mono text-[10.5px] tracking-[.06em] uppercase text-txt-3 truncate">{desc}</span>
                  </span>
                  <span className="ml-auto text-txt-4 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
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
    </Layout>
  );
}


