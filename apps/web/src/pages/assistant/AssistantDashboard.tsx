import { useNamespace } from "../../i18n/useNamespace";
import { useEffect, useMemo, useState } from "react";
import { Activity, Bell, BookOpen, Clock, Layers, Users, WarningTriangle } from "@tapizlabs/ui";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../features/auth";
import { AppInfoCard, AtRiskCard, AttendanceChart, DashboardHero, DashboardKpiCard } from "../../features/dashboard";
import { DashboardSections, useDashboardCustomization, type DashboardSectionDef, type DashboardShortcut } from "../../features/personalization";
import { assistantHomeRoute } from "../../app/routing/routeCatalog";
import { ActivityTimelinePanel } from "../../features/activityLog";
import { SendNotificationModal } from "../../features/notifications";
import { DeferredPanel } from "../../shared/components/overlays/DeferredPanel";
import { PlanStatusCard } from "../../features/plan";
import { useAssistantProfile } from "../../features/settings";
import { DashboardSkeleton } from "../../shared/components/ui/skeleton/DashboardSkeleton";
import { SubjectOverviewCard } from "./dashboard/components";
import { useAssistantDashboardData } from "./dashboard/hooks";
import { DASHBOARD_PAGE_SIZE, DASH_PLACEHOLDER } from "./dashboard/constants";
import { buildKpiSparks, buildQuickLinks } from "./dashboard/view-model";
import apiClient from "@tapizlabs/sdk/client";
import { latinToCyrillic } from "../../utils/latinToCyrillic";

export default function AssistantDashboard() {
  const { t, i18n } = useNamespace("dashboard");
  const { user } = useAuth();
  const { data: profile } = useAssistantProfile();
  const {
    isLoading,
    totalStudents,
    activeSubjCount,
    inactiveSubjCount,
    weeklyReports,
    monthlyReports,
    weeklyAvg,
    monthlyAvg,
    uniqueAtRisk,
    subjectOptions,
    subjectsSorted,
  } = useAssistantDashboardData();
  const { data: departments = [] } = useQuery<{ id: number; name: string; shortName: string | null }[]>({
    queryKey: ["institution", "departments", user?.facultyId],
    queryFn: () => apiClient.get(`/institutions/faculties/${user!.facultyId}/departments`).then((r) => r.data),
    enabled: !!user?.facultyId && !!user?.departmentId,
    staleTime: 5 * 60 * 1000,
  });
  const { data: chairs = [] } = useQuery<{ id: number; name: string; shortName: string | null }[]>({
    queryKey: ["institution", "chairs", user?.departmentId],
    queryFn: () => apiClient.get(`/institutions/departments/${user!.departmentId}/chairs`).then((r) => r.data),
    enabled: !!user?.departmentId && !!user?.chairId,
    staleTime: 5 * 60 * 1000,
  });
  const departmentName = departments.find((d) => d.id === user?.departmentId)?.name ?? null;
  const chairName = chairs.find((ch) => ch.id === user?.chairId)?.name ?? null;
  const isCyrillic = i18n.language === "sr-Cyrl";
  const institutionLabel = (value: string | null) =>
    value && isCyrillic ? latinToCyrillic(value) : value;
  const [now, setNow] = useState(new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const [weeklyPage, setWeeklyPage] = useState(1);
  const [monthlyPage, setMonthlyPage] = useState(1);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const weeklyPageCount = Math.ceil(subjectsSorted.length / DASHBOARD_PAGE_SIZE);
  const weeklyPaged = useMemo(
    () =>
      subjectsSorted.slice(
        (weeklyPage - 1) * DASHBOARD_PAGE_SIZE,
        weeklyPage * DASHBOARD_PAGE_SIZE,
      ),
    [subjectsSorted, weeklyPage],
  );
  const monthlyPageCount = Math.ceil(monthlyReports.length / DASHBOARD_PAGE_SIZE);
  const monthlyPaged = useMemo(
    () =>
      monthlyReports.slice(
        (monthlyPage - 1) * DASHBOARD_PAGE_SIZE,
        monthlyPage * DASHBOARD_PAGE_SIZE,
      ),
    [monthlyReports, monthlyPage],
  );
  const quickLinks = buildQuickLinks({
    qrLabel: t("assistant.shortcuts.qr"),
    qrMeta: t("assistant.shortcuts.qrMeta"),
    scoresheetsLabel: t("assistant.shortcuts.scoresheets"),
    scoresheetsMeta: t("assistant.shortcuts.scoresheetsMeta"),
    calendarLabel: t("assistant.shortcuts.calendar"),
    calendarMeta: t("assistant.shortcuts.calendarMeta"),
  });
  const kpiSparks = buildKpiSparks({ totalStudents, activeSubjCount, weeklyReports, monthlyReports });
  const defaultShortcuts: DashboardShortcut[] = [
    {
      id: "notifications",
      label: t("assistant.shortcuts.notifications"),
      meta: t("assistant.shortcuts.notificationsMeta"),
      icon: <Bell size={18} />,
      onClick: () => setNotifOpen(true),
    },
    ...quickLinks.map((link) => ({ ...link, id: link.to })),
  ];
  const sections: DashboardSectionDef[] = [
    {
      id: "kpi",
      title: t("assistant.sections.kpi"),
      render: () => (
        <>
        <div className="tapiz-stagger grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DashboardKpiCard
            label={t("assistant.kpi.registeredStudents")}
            value={String(totalStudents ?? DASH_PLACEHOLDER)}
            sub={activeSubjCount !== null ? t("assistant.kpi.onSubjects", { count: activeSubjCount }) : undefined}
            spark={kpiSparks.students}
            color="text-txt-1"
            icon={<Users size={19} />}
          />
          <DashboardKpiCard
            label={t("assistant.kpi.activeSubjects")}
            value={String(activeSubjCount ?? DASH_PLACEHOLDER)}
            sub={inactiveSubjCount > 0 ? t("assistant.kpi.inactive", { count: inactiveSubjCount }) : t("assistant.kpi.allActive")}
            spark={kpiSparks.subjects.length > 1 ? kpiSparks.subjects : [0, activeSubjCount ?? 0]}
            color="text-txt-1"
            icon={<BookOpen size={19} />}
          />
          <DashboardKpiCard
            label={t("assistant.kpi.avgAttendance")}
            value={weeklyAvg !== null ? `${weeklyAvg}%` : DASH_PLACEHOLDER}
            sub={t("assistant.kpi.weeklyAvg")}
            spark={kpiSparks.attend.length > 1 ? kpiSparks.attend : [0, weeklyAvg ?? 0]}
            color={weeklyAvg !== null && weeklyAvg < 65 ? "text-warn" : "text-txt-1"}
            icon={<Activity size={19} />}
            trend={weeklyAvg !== null ? { dir: weeklyAvg >= 65 ? "up" : "down", val: `${weeklyAvg}%` } : undefined}
          />
          <DashboardKpiCard
            label={t("assistant.kpi.riskStudents")}
            value={String(uniqueAtRisk.length)}
            sub={monthlyAvg !== null ? t("assistant.kpi.monthlyAvg", { pct: monthlyAvg }) : undefined}
            spark={kpiSparks.risk.length > 1 ? kpiSparks.risk : [0, uniqueAtRisk.length]}
            color={uniqueAtRisk.length === 0 ? "text-good" : "text-warn"}
            icon={uniqueAtRisk.length > 0 ? <WarningTriangle size={19} /> : <Clock size={19} />}
            trend={uniqueAtRisk.length > 0 ? { dir: "up", val: `+${uniqueAtRisk.length}`, tone: "warn" } : { dir: "flat", val: DASH_PLACEHOLDER }}
          />
        </div>
        </>
      ),
    },
    {
      id: "attendanceSubjects",
      title: t("assistant.sections.attendanceSubjects"),
      render: () => (
        <>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <AttendanceChart reports={weeklyReports} />
          <SubjectOverviewCard
            title={t("assistant.charts.subjectsByAttendance")}
            kicker={t("assistant.charts.weeklyReport")}
            emptyMessage={t("assistant.charts.noSubjectData")}
            subjectColumnLabel={t("assistant.charts.subjectCol")}
            sessionsColumnLabel={t("assistant.charts.sessionsCol")}
            avgColumnLabel={t("assistant.charts.avgCol")}
            reports={weeklyPaged}
            totalItems={subjectsSorted.length}
            page={weeklyPage}
            totalPages={weeklyPageCount}
            pageSize={DASHBOARD_PAGE_SIZE}
            onPageChange={setWeeklyPage}
          />
        </div>
        </>
      ),
    },
    {
      id: "monthly",
      title: t("assistant.sections.monthly"),
      render: () => (
        <>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SubjectOverviewCard
            title={t("assistant.charts.monthlyHeadline")}
            kicker={t("assistant.charts.monthlyKicker")}
            emptyMessage={t("assistant.charts.noMonthly")}
            subjectColumnLabel={t("assistant.charts.subjectCol")}
            sessionsColumnLabel={t("assistant.charts.sessionsCol")}
            avgColumnLabel={t("assistant.charts.avgCol")}
            reports={monthlyPaged}
            totalItems={monthlyReports.length}
            page={monthlyPage}
            totalPages={monthlyPageCount}
            pageSize={DASHBOARD_PAGE_SIZE}
            onPageChange={setMonthlyPage}
            isAtRisk={(report) => report.studentsAtRisk.length > 0}
          />
          <AtRiskCard students={uniqueAtRisk} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
        </div>
        </>
      ),
    },
    {
      id: "activity",
      title: t("activity.title"),
      render: () => (
        <>
        <ActivityTimelinePanel />
        </>
      ),
    },
    {
      id: "accountContext",
      title: t("assistant.sections.accountContext"),
      render: () => (
        <>
        <div className="flex flex-col gap-3">
          <PlanStatusCard />
          {(user?.departmentId || user?.chairId) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="tapiz-card relative isolate flex flex-col overflow-hidden p-5">
                {/* Mini decorative corner doodle - Android dashboard-card parity. */}
                <Layers size={64} className="pointer-events-none absolute -bottom-3 -right-3 -z-10 -rotate-12 tapiz-glyph-soft" />
                <span className="text-xs font-semibold text-txt-3">{t("assistant.institutionCard.departmentLabel")}</span>
                <span className="mt-1 font-semibold text-txt-1 text-sm">{institutionLabel(departmentName) ?? t("assistant.institutionCard.notAssigned")}</span>
              </div>
              <div className="tapiz-card relative isolate flex flex-col overflow-hidden p-5">
                <Users size={64} className="pointer-events-none absolute -bottom-3 -right-3 -z-10 -rotate-12 tapiz-glyph-soft" />
                <span className="text-xs font-semibold text-txt-3">{t("assistant.institutionCard.chairLabel")}</span>
                <span className="mt-1 font-semibold text-txt-1 text-sm">{institutionLabel(chairName) ?? t("assistant.institutionCard.notAssigned")}</span>
              </div>
            </div>
          )}
        </div>
        </>
      ),
    },
    {
      id: "about",
      title: t("assistant.sections.about"),
      render: () => (
        <>
        <AppInfoCard />
        </>
      ),
    },
  ];
  const dash = useDashboardCustomization({
    id: "assistant",
    sections,
    defaultShortcuts,
    maxShortcuts: 6,
    homeRoute: assistantHomeRoute,
  });
  if (isLoading) {
    return <DashboardSkeleton />;
  }
  return (
    <>
        <div className="flex flex-col gap-8 pb-4">
          <DashboardHero
            now={now}
            firstName={profile?.firstName ?? user?.firstName ?? t("assistant.heroFallback")}
            roleLabel={t("assistant.heroFallback")}
            actions={dash.shortcuts}
            facultyLogoUrl={user?.facultyLogoUrl}
            facultyName={user?.facultyName}
            universityName={user?.universityName}
          />
          <DashboardSections customization={dash} />
        </div>
      <DeferredPanel value={notifOpen || null}>
        {(_value, open) => (
          <SendNotificationModal isOpen={open} onClose={() => setNotifOpen(false)} />
        )}
      </DeferredPanel>
    </>
  );
}
