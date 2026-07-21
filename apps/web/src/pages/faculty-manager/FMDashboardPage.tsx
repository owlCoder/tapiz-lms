import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { SectionHeader } from "../../features/dashboard";
import { ArrowRight, Book, Grid, Skeleton, UserCheck, Users } from "@tapizlabs/ui";
import { facultyManagerService, FacultyKpiDashboard, FacultyHealthScoreCard, AssistantWorkloadTable } from "../../features/facultyManager";
import { AppInfoCard } from "../../features/dashboard";
import { StatusBar } from "../../features/dashboard";
import { PlanStatusCard } from "../../features/plan/PlanStatusCard";
import { FMDashboardKpiCard } from "./FMDashboardKpiCard";
import { ActivityTimelinePanel } from "../../features/activityLog";

function pad(n: number) { return String(n).padStart(2, "0"); }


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
      <div className="flex flex-col gap-0">

        {/* Hero */}
        <section className="grid gap-7 pb-7 pt-2 grid-cols-1 lg:grid-cols-2">
          <div>
            <div className=" text-[11px] font-semibold text-txt-3 flex items-center gap-3 mb-3.5">
              <span className="w-2 h-2 rounded-full bg-primary-300 shrink-0" />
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
            <div className="font-semibold flex gap-5 flex-wrap text-sm text-txt-2 mt-3.5">
              <span className=" text-[11px] font-semibold text-primary-300">{t("fm.label")}</span>
            </div>
            {facultyLabel && (
              <p className="text-[12px] text-txt-4 mt-2">{facultyLabel}</p>
            )}
          </div>

          {/* Pill stats */}
          <div className="rounded-lg border border-border bg-ink-200 self-end flex">
            {[
              { label: t("fm.kpi.assistants"), value: String(assistants.length), loading: loadingAssistants },
              { label: t("fm.kpi.students"),   value: String(students.length),   loading: loadingStudents },
              { label: t("fm.kpi.departments"), value: String(departments.length), loading: loadingDepts },
            ].map(({ label, value, loading }, i) => (
              <div key={i} className="p-3.5 px-4 border-r border-border last:border-r-0 flex-1 flex flex-col">
                <div className=" text-[11px] font-semibold text-txt-3">{label}</div>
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
            <div className="grid grid-cols-1 sm:grid-cols-3 rounded-lg overflow-hidden border border-border bg-border gap-px">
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
                        <div className=" text-[11px] font-semibold text-txt-3">{label}</div>
                      </div>
                      <Skeleton className="h-8 w-16 mt-1" />
                    </div>
                  ))}
                </>
              ) : (
                <>
                  <FMDashboardKpiCard label={t("fm.kpi.assistants")} value={String(assistants.length)} sub={t("fm.kpi.teachingStaff")} icon={<Users size={14} />} />
                  <FMDashboardKpiCard label={t("fm.kpi.students")} value={String(students.length)} sub={t("fm.kpi.enrolledStudents")} icon={<UserCheck size={14} />} />
                  <FMDashboardKpiCard label={t("fm.kpi.departments")} value={String(departments.length)} sub={t("fm.kpi.orgUnits")} icon={<Grid size={14} />} />
                </>
              )}
            </div>
          </section>

          {/* Module quick nav */}
          <section>
            <SectionHeader num="02" title={t("fm.sections.modules")} />
            <div className="grid grid-cols-1 rounded-lg overflow-hidden border border-border bg-border gap-px md:grid-cols-2 xl:grid-cols-4">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="group relative flex items-center gap-3.5 bg-ink-200 py-4.5 px-5 transition-colors hover:bg-ink-300 no-underline"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-0.75 ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <span className="rounded-lg w-9 h-9 bg-ink-300 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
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

          {/* 03 · Institution health score */}
          <section>
            <SectionHeader num="03" title={t("fm.sections.healthScore")} />
            <FacultyHealthScoreCard />
          </section>

          {/* 04 · Analytics KPI */}
          <section>
            <SectionHeader num="04" title={t("fm.sections.subjectAnalytics")} />
            <FacultyKpiDashboard />
          </section>

          {/* 05 · Assistant workload */}
          <section>
            <SectionHeader num="05" title={t("fm.sections.assistantWorkload")} />
            <AssistantWorkloadTable />
          </section>

          {/* 06 · Activity timeline */}
          <section>
            <SectionHeader num="06" title={t("activity.title")} />
            <ActivityTimelinePanel mode="faculty" />
          </section>

          {/* 07 · O aplikaciji */}
          <section>
            <SectionHeader num="07" title={t("fm.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
  );
}


