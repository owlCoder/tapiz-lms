import { useNamespace } from "../../i18n/useNamespace";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "../../shared/components/layout/UILayout";
import { useAssistantProfile } from "../../features/settings/hooks/useProfileQueries";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { AtRiskCard } from "../../features/dashboard/components/card/AtRiskCard";
import { AttendanceChart } from "../../features/dashboard/components/charts/AttendanceChart";
import { DashboardKpiCard } from "../../features/dashboard/components/kpi/KpiCard";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { DashboardHero } from "../../features/dashboard/components/hero/DashboardHero";
import { StatusBar } from "../../features/dashboard/components/hero/StatusBar";
import { PlanStatusCard } from "../../features/plan/PlanStatusCard";
import { SendNotificationModal } from "../../features/notifications";
import { QrCode, FileText, Calendar } from "../../shared/components/icons";
import { AppInfoCard } from "../../features/dashboard";
import { DashboardSkeleton } from "../../shared/components/ui/skeleton/DashboardSkeleton";
import { QuickActionsSection, SubjectOverviewCard } from "./dashboard/components";
import { useAssistantDashboardData } from "./dashboard/hooks";
import { DASHBOARD_PAGE_SIZE, DASH_PLACEHOLDER } from "./dashboard/constants";
import type { QuickLink } from "./dashboard/types";
import apiClient from "../../services/apiClient";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

export default function AssistantDashboard() {
  const { t } = useNamespace("dashboard");
  const { user } = useAuth();
  const { data: profile } = useAssistantProfile();
  const {
    isLoading,
    totalStudents,
    activeSubjCount,
    inactiveSubjCount,
    weeklyReports,
    monthlyReports,
    weeklyTotalSessions,
    weeklyAvg,
    monthlyAvg,
    uniqueAtRisk,
    subjectOptions,
    subjectsSorted,
  } = useAssistantDashboardData();

  const { data: departments = [] } = useQuery<{ id: number; name: string; shortName: string | null }[]>({
    queryKey: ["institution", "departments", user?.facultyId],
    queryFn: () => apiClient.get(`/institution/faculties/${user!.facultyId}/departments`).then((r) => r.data),
    enabled: !!user?.facultyId && !!user?.departmentId,
    staleTime: 5 * 60 * 1000,
  });

  const { data: chairs = [] } = useQuery<{ id: number; name: string; shortName: string | null }[]>({
    queryKey: ["institution", "chairs", user?.departmentId],
    queryFn: () => apiClient.get(`/institution/departments/${user!.departmentId}/chairs`).then((r) => r.data),
    enabled: !!user?.departmentId && !!user?.chairId,
    staleTime: 5 * 60 * 1000,
  });

  const departmentName = departments.find((d) => d.id === user?.departmentId)?.name ?? null;
  const chairName = chairs.find((ch) => ch.id === user?.chairId)?.name ?? null;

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

  const quickLinks: QuickLink[] = [
    {
      label: t("assistant.shortcuts.qr"),
      to: "/assistant/qr",
      icon: <QrCode size={18} />,
      meta: t("assistant.shortcuts.qrMeta"),
    },
    {
      label: t("assistant.shortcuts.scoresheets"),
      to: "/assistant/score-sheets",
      icon: <FileText size={18} />,
      meta: t("assistant.shortcuts.scoresheetsMeta"),
    },
    {
      label: t("assistant.shortcuts.calendar"),
      to: "/assistant/calendar",
      icon: <Calendar size={18} />,
      meta: t("assistant.shortcuts.calendarMeta"),
    },
  ];

  const kpiSparks = {
    students: [0, totalStudents ?? 0],
    subjects: Array(9).fill(activeSubjCount ?? 0),
    attend: weeklyReports.map((report) => Math.round(report.avgAttendancePct)),
    risk: monthlyReports.map((report) => report.studentsAtRisk.length),
  };

  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const pillData = [
    { label: t("assistant.kpi.registeredStudents"), value: String(totalStudents ?? DASH_PLACEHOLDER), cls: "" },
    {
      label: t("assistant.shortcuts.attendance", "Attendance"),
      value: weeklyAvg !== null ? `${weeklyAvg}%` : DASH_PLACEHOLDER,
      cls: "",
    },
    {
      label: t("assistant.shortcuts.atRisk"),
      value: String(uniqueAtRisk.length),
      cls: uniqueAtRisk.length > 0 ? "text-warn" : "",
    },
    {
      label: t("assistant.shortcuts.time"),
      value: <span className="font-mono">{timeStr}</span>,
      cls: "hidden text-primary-300 lg:flex",
    },
  ];

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  return (
    <>
      <Layout wide>
        <div className="flex flex-col gap-0">
          <DashboardHero
            now={now}
            firstName={profile?.firstName ?? user?.firstName ?? "asistent"}
            activeSubjCount={activeSubjCount}
            weeklyTotalSessions={weeklyTotalSessions}
            uniqueAtRiskCount={uniqueAtRisk.length}
            pillData={pillData}
            facultyLogoUrl={user?.facultyLogoUrl}
            facultyName={user?.facultyName}
            facultyShortName={user?.facultyShortName}
            universityName={user?.universityName}
            universityShortName={user?.universityShortName}
          />

          <StatusBar />

          <div className="flex flex-col gap-7 py-7">
            <section>
              <SectionHeader num="00" title={t("assistant.sections.licenseStatus")} />
              <PlanStatusCard />
            </section>

            {(user?.departmentId || user?.chairId) && (
              <section>
                <SectionHeader num="01" title={t("assistant.sections.shortcuts")} />
                <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2">
                  <div className="flex flex-col p-4 bg-ink-200">
                    <span className="font-mono text-[9.5px] tracking-[.18em] text-txt-4 uppercase">{t("assistant.institutionCard.departmentLabel")}</span>
                    <span className="mt-1 font-semibold text-txt-1 text-[14px]">{departmentName ?? t("assistant.institutionCard.notAssigned")}</span>
                  </div>
                  <div className="flex flex-col p-4 bg-ink-200">
                    <span className="font-mono text-[9.5px] tracking-[.18em] text-txt-4 uppercase">{t("assistant.institutionCard.chairLabel")}</span>
                    <span className="mt-1 font-semibold text-txt-1 text-[14px]">{chairName ?? t("assistant.institutionCard.notAssigned")}</span>
                  </div>
                </div>
              </section>
            )}

            <section>
              <SectionHeader num="02" title={t("assistant.sections.shortcuts")} />
              <QuickActionsSection
                quickLinks={quickLinks}
                notificationsLabel={t("assistant.shortcuts.notifications")}
                notificationsMeta={t("assistant.shortcuts.notificationsMeta")}
                onNotificationOpen={() => setNotifOpen(true)}
              />
            </section>

            <section>
              <SectionHeader num="03" title={t("assistant.sections.kpi")} />
              <div className="grid grid-cols-1 gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
                <DashboardKpiCard
                  label={t("assistant.kpi.registeredStudents")}
                  value={String(totalStudents ?? DASH_PLACEHOLDER)}
                  sub={activeSubjCount !== null ? t("assistant.kpi.onSubjects", { count: activeSubjCount }) : undefined}
                  spark={kpiSparks.students}
                  color="text-txt-1"
                />
                <DashboardKpiCard
                  label={t("assistant.kpi.activeSubjects")}
                  value={String(activeSubjCount ?? DASH_PLACEHOLDER)}
                  sub={inactiveSubjCount > 0 ? t("assistant.kpi.inactive", { count: inactiveSubjCount }) : t("assistant.kpi.allActive")}
                  spark={kpiSparks.subjects.length > 1 ? kpiSparks.subjects : [0, activeSubjCount ?? 0]}
                  color="text-txt-1"
                />
                <DashboardKpiCard
                  label={t("assistant.kpi.avgAttendance")}
                  value={weeklyAvg !== null ? `${weeklyAvg}%` : DASH_PLACEHOLDER}
                  sub={t("assistant.kpi.weeklyAvg")}
                  spark={kpiSparks.attend.length > 1 ? kpiSparks.attend : [0, weeklyAvg ?? 0]}
                  color={weeklyAvg !== null && weeklyAvg < 65 ? "text-warn" : "text-txt-1"}
                  trend={weeklyAvg !== null ? { dir: weeklyAvg >= 65 ? "up" : "down", val: `${weeklyAvg}%` } : undefined}
                />
                <DashboardKpiCard
                  label={t("assistant.kpi.riskStudents")}
                  value={String(uniqueAtRisk.length)}
                  sub={monthlyAvg !== null ? t("assistant.kpi.monthlyAvg", { pct: monthlyAvg }) : undefined}
                  spark={kpiSparks.risk.length > 1 ? kpiSparks.risk : [0, uniqueAtRisk.length]}
                  color={uniqueAtRisk.length === 0 ? "text-good" : "text-warn"}
                  trend={uniqueAtRisk.length > 0 ? { dir: "up", val: `+${uniqueAtRisk.length}` } : { dir: "flat", val: DASH_PLACEHOLDER }}
                />
              </div>
            </section>

            <section>
              <SectionHeader num="04" title={t("assistant.sections.attendanceSubjects")} />
              <div className="grid grid-cols-1 gap-px border border-border bg-border lg:grid-cols-2">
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
            </section>

            <section>
              <SectionHeader num="05" title={t("assistant.sections.monthly")} />
              <div className="grid grid-cols-1 gap-px border border-border bg-border lg:grid-cols-2">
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
                <div className="bg-ink-200">
                  <AtRiskCard students={uniqueAtRisk} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
                </div>
              </div>
            </section>

            <section>
              <SectionHeader num="06" title={t("assistant.sections.about")} />
              <AppInfoCard />
            </section>
          </div>
        </div>
      </Layout>

      {notifOpen && <SendNotificationModal onClose={() => setNotifOpen(false)} />}
    </>
  );
}

