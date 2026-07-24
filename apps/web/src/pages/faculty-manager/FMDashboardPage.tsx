import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { DashboardHero, SectionHeader } from "../../features/dashboard";
import { ArrowRight, Book, Grid, Skeleton, Surface, UserCheck, Users } from "@tapizlabs/ui";
import { facultyManagerService, FacultyKpiDashboard, FacultyHealthScoreCard, AssistantWorkloadTable, DepartmentComparisonTable } from "../../features/facultyManager";
import { AppInfoCard, TileDoodle } from "../../features/dashboard";
import { StatusBar } from "../../features/dashboard";
import { PlanStatusCard } from "../../features/plan/PlanStatusCard";
import { FMDashboardKpiCard } from "./FMDashboardKpiCard";
import { ActivityTimelinePanel } from "../../features/activityLog";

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

        <StatusBar />

        <div className="flex flex-col gap-8">

          {/* 00 · Plan status */}
          <section>
            <SectionHeader num="00" title={t("fm.sections.licenseStatus")} />
            <PlanStatusCard />
          </section>

          {/* KPI section */}
          <section>
            <SectionHeader num="01" title={t("fm.sections.facultyOverview")} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {isLoading ? (
                <>
                  {[
                    { label: t("fm.kpi.assistants"), icon: <Users size={14} /> },
                    { label: t("fm.kpi.students"),   icon: <UserCheck size={14} /> },
                    { label: t("fm.kpi.departments"), icon: <Grid size={14} /> },
                  ].map(({ label, icon }) => (
                    <Surface key={label} radius="xl" className="flex flex-col gap-1.5 border-border/60 shadow-sm">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-primary-300">{icon}</span>
                        <div className="text-xs font-semibold text-txt-3">{label}</div>
                      </div>
                      <Skeleton className="h-8 w-16 mt-1" />
                    </Surface>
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
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="group relative isolate flex items-center gap-3.5 overflow-hidden rounded-2xl border border-border/60 bg-(--tapiz-bg-surface) px-5 py-4.5 shadow-sm transition-colors hover:border-primary-300/25 hover:bg-ink-300 no-underline"
                >
                  <TileDoodle icon={icon} />
                  <span className={`absolute left-0 top-0 bottom-0 w-0.75 ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-ink-300 text-primary-300">
                    {icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-semibold text-sm text-txt-1">{label}</span>
                    <span className="block mt-0.5 text-xs font-semibold text-txt-3 truncate">{desc}</span>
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

          {/* 06 · Department comparison */}
          <section>
            <SectionHeader num="06" title={t("fm.sections.departmentComparison")} />
            <DepartmentComparisonTable />
          </section>

          {/* 07 · Activity timeline */}
          <section>
            <SectionHeader num="07" title={t("activity.title")} />
            <ActivityTimelinePanel mode="faculty" />
          </section>

          {/* 08 · O aplikaciji */}
          <section>
            <SectionHeader num="08" title={t("fm.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
  );
}

