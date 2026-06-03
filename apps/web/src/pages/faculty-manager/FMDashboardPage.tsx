import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { useAuth } from "../../features/auth";
import { SectionHeader } from "../../features/dashboard";
import { Skeleton } from "../../shared/components/ui/skeleton/Skeleton";
import { facultyManagerService, FacultyKpiDashboard } from "../../features/facultyManager";
import { ActivityTimelinePanel } from "../../features/activityLog";
import { Users, Grid, UserCheck, Book } from "../../shared/components/icons";
import { AppInfoCard } from "../../features/dashboard";
import { StatusBar } from "../../features/dashboard";
import { PlanStatusCard } from "../../features/plan/PlanStatusCard";

function pad(n: number) { return String(n).padStart(2, "0"); }

function KpiCard({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon: React.ReactNode }) {
  return (
    <div className="bg-ink-200 p-4.5 flex flex-col gap-1.5">
      <div className="flex items-center gap-2 mb-0.5">
        <span className="text-primary-300">{icon}</span>
        <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
      </div>
      <div className="font-display font-bold text-[28px] leading-none text-txt-1">{value}</div>
      {sub && <div className="font-mono text-[10px] text-txt-4">{sub}</div>}
    </div>
  );
}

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

  const isLoading = loadingAssistants || loadingStudents || loadingDepts;

  const SECTIONS = [
    { label: t("fm.modules.assistants"),    to: "/faculty-manager/assistants",    desc: t("fm.modules.assistantsDesc"),    icon: <Users size={18} />,     accent: "bg-primary-300" },
    { label: t("fm.modules.students"),      to: "/faculty-manager/students",      desc: t("fm.modules.studentsDesc"),      icon: <UserCheck size={18} />, accent: "bg-primary-300" },
    { label: t("fm.modules.departments"),   to: "/faculty-manager/departments",   desc: t("fm.modules.departmentsDesc"),   icon: <Grid size={18} />,      accent: "bg-signal-400" },
    { label: t("fm.modules.studyPrograms"), to: "/faculty-manager/study-programs", desc: t("fm.modules.studyProgramsDesc"), icon: <Book size={18} />,      accent: "bg-signal-400" },
  ];

  const dayName = t(`greetings.days.${now.getDay()}`);
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

  const facultyLabel = [user?.facultyShortName, user?.universityShortName].filter(Boolean).join(" · ");

  return (
    <Layout wide>
      <div className="flex flex-col gap-0">

        {/* Hero */}
        <section className="grid gap-7 pb-7 pt-2 grid-cols-1 lg:grid-cols-2">
          <div>
            <div className="font-mono text-[10.5px] tracking-[.18em] uppercase text-txt-3 flex items-center gap-3 mb-3.5">
              <span className="w-2 h-2 bg-primary-300 shrink-0" />
              <span>{dayName} · {dateStr} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
            </div>
            <h1 className="font-display font-semibold leading-[1.02] tracking-tight" style={{ fontSize: "clamp(28px, 4vw, 44px)" }}>
              {now.getHours() >= 6 && now.getHours() < 12 ? t("greetings.morning") : now.getHours() < 20 ? t("greetings.afternoon") : t("greetings.evening")},{" "}
              <span className="text-primary-300 relative inline-block px-0.5 isolate">
                {user?.firstName ?? t("greetings.managerFallback")}
                <span className="absolute left-0 right-0 -bottom-1 h-1.5 bg-signal-400 -z-10" />
              </span>
              <span className="text-signal-400">.</span>
            </h1>
            <div className="flex gap-5 flex-wrap font-mono text-sm text-txt-2 tracking-[.02em] mt-3.5">
              <span className="font-mono text-[10.5px] tracking-[.12em] uppercase text-primary-300">{t("fm.label")}</span>
            </div>
            {facultyLabel && (
              <p className="font-mono text-[11px] text-txt-4 mt-2">{facultyLabel}</p>
            )}
          </div>

          {/* Pill stats */}
          <div className="border border-border bg-ink-200 self-end flex">
            {[
              { label: t("fm.kpi.assistants"), value: String(assistants.length), loading: loadingAssistants },
              { label: t("fm.kpi.students"),   value: String(students.length),   loading: loadingStudents },
              { label: t("fm.kpi.departments"), value: String(departments.length), loading: loadingDepts },
            ].map(({ label, value, loading }, i) => (
              <div key={i} className="p-3.5 px-4 border-r border-border last:border-r-0 flex-1 flex flex-col">
                <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
                {loading
                  ? <Skeleton className="h-6 w-10 mt-1.5" />
                  : <div className="font-display font-semibold text-[22px] mt-1.5 leading-none text-txt-1">{value}</div>}
              </div>
            ))}
          </div>
        </section>

        <StatusBar />

        <div className="py-7 flex flex-col gap-7">

          {/* 00 · Plan status */}
          <section>
            <SectionHeader num="00" title={t("fm.sections.licenseStatus")} />
            <PlanStatusCard />
          </section>

          {/* KPI section */}
          <section>
            <SectionHeader num="01" title={t("fm.sections.facultyOverview")} />
            <div className="grid grid-cols-1 sm:grid-cols-3 border border-border bg-border gap-px">
              {isLoading ? (
                <>
                  {[
                    { label: t("fm.kpi.assistants"), icon: <Users size={14} /> },
                    { label: t("fm.kpi.students"),   icon: <UserCheck size={14} /> },
                    { label: t("fm.kpi.departments"), icon: <Grid size={14} /> },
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
                  <KpiCard label={t("fm.kpi.assistants")} value={String(assistants.length)} sub={t("fm.kpi.teachingStaff")} icon={<Users size={14} />} />
                  <KpiCard label={t("fm.kpi.students")} value={String(students.length)} sub={t("fm.kpi.enrolledStudents")} icon={<UserCheck size={14} />} />
                  <KpiCard label={t("fm.kpi.departments")} value={String(departments.length)} sub={t("fm.kpi.orgUnits")} icon={<Grid size={14} />} />
                </>
              )}
            </div>
          </section>

          {/* Module quick nav */}
          <section>
            <SectionHeader num="02" title={t("fm.sections.modules")} />
            <div className="grid grid-cols-1 border border-border bg-border gap-px md:grid-cols-2 xl:grid-cols-4">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="group relative flex items-center gap-3.5 bg-ink-200 p-[18px_20px] transition-colors hover:bg-ink-300 no-underline"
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

          {/* 03 · Analytics KPI */}
          <section>
            <SectionHeader num="03" title={t("fm.sections.subjectAnalytics")} />
            <FacultyKpiDashboard />
          </section>

          {/* 04 · Activity timeline */}
          <section>
            <SectionHeader num="04" title={t("activity.title")} />
            <ActivityTimelinePanel mode="faculty" />
          </section>

          {/* 05 · O aplikaciji */}
          <section>
            <SectionHeader num="05" title={t("fm.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
    </Layout>
  );
}
