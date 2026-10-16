import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { DashboardHero, SectionHeader } from "../../features/dashboard";
import { ArrowRight, Book, Grid, UserCheck, Users } from "@tapizlabs/ui";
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


  const SECTIONS = [
    { label: t("fm.modules.assistants"),    to: facultyManagerRoutes.assistants,    desc: t("fm.modules.assistantsDesc"),    icon: <Users size={18} />,     accent: "bg-primary-300" },
    { label: t("fm.modules.students"),      to: facultyManagerRoutes.students,      desc: t("fm.modules.studentsDesc"),      icon: <UserCheck size={18} />, accent: "bg-primary-300" },
    { label: t("fm.modules.departments"),   to: facultyManagerRoutes.departments,   desc: t("fm.modules.departmentsDesc"),   icon: <Grid size={18} />,      accent: "bg-signal-400" },
    { label: t("fm.modules.studyPrograms"), to: facultyManagerRoutes.studyPrograms, desc: t("fm.modules.studyProgramsDesc"), icon: <Book size={18} />,      accent: "bg-signal-400" },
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

        <div className="flex flex-col gap-8">

          {/* 00 · Plan status */}
          <section>
            <SectionHeader title={t("fm.sections.licenseStatus")} />
            <PlanStatusCard />
          </section>

          {/* Headline figures live in the hero; repeating them here only pushed the modules down. */}

          {/* Module quick nav */}
          <section>
            <SectionHeader title={t("fm.sections.modules")} />
            <div className="tapiz-stagger grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              {SECTIONS.map(({ label, to, desc, icon, accent }) => (
                <Link
                  key={to}
                  to={to}
                  className="tapiz-card tapiz-card-interactive group relative isolate flex items-center gap-3.5 overflow-hidden px-5 py-4.5 hover:bg-ink-300 no-underline"
                >
                  <span className={`absolute left-0 top-0 bottom-0 w-0.75 ${accent} opacity-0 group-hover:opacity-100 transition-opacity`} />
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-ink-300 text-primary-300">
                    {icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-semibold text-sm text-txt-1">{label}</span>
                    <span className="mt-0.5 line-clamp-2 text-xs-plus text-txt-3">{desc}</span>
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
            <SectionHeader title={t("fm.sections.healthScore")} />
            <FacultyHealthScoreCard />
          </section>

          {/* 04 · Analytics KPI */}
          <section>
            <SectionHeader title={t("fm.sections.subjectAnalytics")} />
            <FacultyKpiDashboard />
          </section>

          {/* 05 · Assistant workload */}
          <section>
            <SectionHeader title={t("fm.sections.assistantWorkload")} />
            <AssistantWorkloadTable />
          </section>

          {/* 06 · Department comparison */}
          <section>
            <SectionHeader title={t("fm.sections.departmentComparison")} />
            <DepartmentComparisonTable />
          </section>

          {/* 07 · Activity timeline */}
          <section>
            <SectionHeader title={t("activity.title")} />
            <ActivityTimelinePanel mode="faculty" />
          </section>

          {/* 08 · O aplikaciji */}
          <section>
            <SectionHeader title={t("fm.sections.about")} />
            <AppInfoCard />
          </section>

        </div>
      </div>
  );
}
