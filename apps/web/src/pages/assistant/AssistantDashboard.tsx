import { useNamespace } from '../../i18n/useNamespace';
import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import Layout from "../../shared/components/layout/UILayout";
import { EmptyState } from "../../shared/components/shared/EmptyState";
import { useWeeklyReport, useMonthlyReport } from "../../features/analytics/hooks/useReportQueries";
import { useStudents } from "../../features/students/hooks/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../features/subjects/hooks/useSubjectQueries";
import { useAssistantProfile } from "../../features/settings/hooks/useProfileQueries";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { AtRiskCard } from "../../features/dashboard/components/card/AtRiskCard";
import { AttendanceChart } from "../../features/dashboard/components/charts/AttendanceChart";
import { DashboardKpiCard } from "../../features/dashboard/components/kpi/KpiCard";
import { SubjectRow } from "../../features/dashboard/components/SubjectRow";
import { SectionHeader } from "../../features/dashboard/components/SectionHeader";
import { DashboardHero } from "../../features/dashboard/components/hero/DashboardHero";
import { StatusBar } from "../../features/dashboard/components/hero/StatusBar";
import { PlanStatusCard } from "../../features/plan/PlanStatusCard";
import { SendNotificationModal } from "../../features/notifications/SendNotificationModal";
import { QrCode, FileText, Calendar, Info, Table, Bell } from "../../shared/components/icons";
import { AppInfoCard } from "../../features/dashboard/components/AppInfoCard";
import type { AtRiskStudent } from "../../shared/types/StatsRow";
import { DashboardSkeleton } from "../../shared/components/ui/skeleton/DashboardSkeleton";
import { Pagination } from "../../shared/components/shared/Pagination";

function pad(n: number) { return String(n).padStart(2, "0"); }

export default function AssistantDashboard() {
  const { t } = useNamespace('dashboard');
  const { user } = useAuth();
  const { data: weeklyReport, isLoading: loadingWeekly } = useWeeklyReport();
  const { data: monthlyReport, isLoading: loadingMonthly } = useMonthlyReport();
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 1);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();
  const { data: profile } = useAssistantProfile();

  const [now, setNow] = useState(new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const [weeklyPage, setWeeklyPage] = useState(1);
  const [monthlyPage, setMonthlyPage] = useState(1);
  const PAGE_SIZE = 3;

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const isLoading = loadingWeekly || loadingMonthly || loadingStudents || loadingSubjects;

  const totalStudents = studentsPage?.total ?? null;
  const activeSubjCount = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;
  const weeklyReports = useMemo(() => weeklyReport?.reports ?? [], [weeklyReport]);
  const monthlyReports = useMemo(() => monthlyReport?.reports ?? [], [monthlyReport]);
  const weeklyTotalSessions = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);

  const weeklyTotalWeight = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);
  const weeklyAvg = weeklyTotalWeight > 0
    ? Math.round(weeklyReports.reduce((s, r) => s + r.avgAttendancePct * r.totalSessions, 0) / weeklyTotalWeight)
    : null;
  const monthlyTotalWeight = monthlyReports.reduce((s, r) => s + r.totalSessions, 0);
  const monthlyAvg = monthlyTotalWeight > 0
    ? Math.round(monthlyReports.reduce((s, r) => s + r.avgAttendancePct * r.totalSessions, 0) / monthlyTotalWeight)
    : null;

  const uniqueAtRisk: AtRiskStudent[] = monthlyReports
    .flatMap((r) => r.studentsAtRisk.map((s) => ({ ...s, subjectName: r.subjectName, subjectCode: r.subjectCode, threshold: r.absenceThreshold })))
    .filter((s, i, arr) => arr.findIndex((x) => x.studentId === s.studentId) === i);

  const subjectOptions = monthlyReports.map((r) => ({ id: r.subjectId, name: r.subjectName, academicYear: r.academicYear }));
  const subjectsSorted = useMemo(
    () => [...weeklyReports].sort((a, b) => b.avgAttendancePct - a.avgAttendancePct),
    [weeklyReports],
  );

  const weeklyPageCount = Math.ceil(subjectsSorted.length / PAGE_SIZE);
  const weeklyPaged = useMemo(
    () => subjectsSorted.slice((weeklyPage - 1) * PAGE_SIZE, weeklyPage * PAGE_SIZE),
    [subjectsSorted, weeklyPage],
  );
  const monthlyPageCount = Math.ceil(monthlyReports.length / PAGE_SIZE);
  const monthlyPaged = useMemo(
    () => monthlyReports.slice((monthlyPage - 1) * PAGE_SIZE, monthlyPage * PAGE_SIZE),
    [monthlyReports, monthlyPage],
  );

  if (isLoading) return <DashboardSkeleton />;

  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

  const quickLinks = [
    { label: t("dashboard.assistant.shortcuts.qr"), to: "/assistant/qr", icon: <QrCode size={18} />, meta: t("dashboard.assistant.shortcuts.qrMeta") },
    { label: t("dashboard.assistant.shortcuts.scoresheets"), to: "/assistant/score-sheets", icon: <FileText size={18} />, meta: t("dashboard.assistant.shortcuts.scoresheetsMeta") },
    { label: t("dashboard.assistant.shortcuts.calendar"), to: "/assistant/calendar", icon: <Calendar size={18} />, meta: t("dashboard.assistant.shortcuts.calendarMeta") },
  ];

  const kpiSparks = {
    students: [0, totalStudents ?? 0],
    subjects: Array(9).fill(activeSubjCount ?? 0),
    attend: weeklyReports.map((r) => Math.round(r.avgAttendancePct)),
    risk: monthlyReports.map((r) => r.studentsAtRisk.length),
  };

  const pillData = [
    { label: t("dashboard.assistant.kpi.registeredStudents"), value: String(totalStudents ?? "—"), cls: "" },
    { label: t("dashboard.assistant.shortcuts.attendance", "Attendance"), value: weeklyAvg !== null ? `${weeklyAvg}%` : "—", cls: "" },
    { label: t("dashboard.assistant.shortcuts.atRisk"), value: String(uniqueAtRisk.length), cls: uniqueAtRisk.length > 0 ? "text-warn" : "" },
    { label: t("dashboard.assistant.shortcuts.time"), value: <span className="font-mono">{timeStr}</span>, cls: "text-primary-300 hidden lg:flex" },
  ];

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
          />

          <StatusBar />

          <div className="py-7 flex flex-col gap-7">

            {/* 00 · Plan status */}
            <section>
              <SectionHeader num="00" title={t("dashboard.assistant.sections.licenseStatus")} />
              <PlanStatusCard />
            </section>

            {/* 01 · Quick actions */}
            <section>
              <SectionHeader num="01" title={t("dashboard.assistant.sections.shortcuts")} />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border bg-border gap-px">
                {/* Notification tile — button */}
                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  className="group flex items-center gap-3.5 p-[18px_20px] bg-ink-200 relative hover:bg-ink-300 transition-colors text-left w-full"
                >
                  <span className="absolute left-0 top-0 bottom-0 w-0.75 bg-primary-300 opacity-0 group-hover:opacity-100 transition-opacity" />
                  <span className="w-9 h-9 bg-ink-300 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
                    <Bell size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-display font-semibold text-sm text-txt-1">{t("dashboard.assistant.shortcuts.notifications")}</span>
                    <span className="block mt-0.5 font-mono text-[10.5px] tracking-[.06em] uppercase text-txt-3 truncate">
                      {t("dashboard.assistant.shortcuts.notificationsMeta")}
                    </span>
                  </span>
                  <span className="ml-auto text-txt-4 group-hover:text-primary-300 group-hover:translate-x-0.5 transition-all">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </button>

                {/* Link tiles */}
                {quickLinks.map((action) => (
                  <Link
                    key={action.to}
                    to={action.to}
                    className="group flex items-center gap-3.5 p-[18px_20px] bg-ink-200 relative hover:bg-ink-300 transition-colors"
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.75 bg-signal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <span className="w-9 h-9 bg-ink-300 border border-border-hi flex items-center justify-center text-primary-300 shrink-0">
                      {action.icon}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display font-semibold text-sm text-txt-1">{action.label}</span>
                      <span className="block mt-0.5 font-mono text-[10.5px] tracking-[.06em] uppercase text-txt-3 truncate">{action.meta}</span>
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

            {/* 02 · KPI cards */}
            <section>
              <SectionHeader num="02" title={t("dashboard.assistant.sections.kpi")} />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border bg-border gap-px">
                <DashboardKpiCard
                  label={t("dashboard.assistant.kpi.registeredStudents")}
                  value={String(totalStudents ?? "—")}
                  sub={activeSubjCount !== null ? t("dashboard.assistant.kpi.onSubjects", { count: activeSubjCount }) : undefined}
                  spark={kpiSparks.students}
                  color="text-txt-1"
                />
                <DashboardKpiCard
                  label={t("dashboard.assistant.kpi.activeSubjects")}
                  value={String(activeSubjCount ?? "—")}
                  sub={inactiveSubjCount > 0 ? t("dashboard.assistant.kpi.inactive", { count: inactiveSubjCount }) : t("dashboard.assistant.kpi.allActive")}
                  spark={kpiSparks.subjects.length > 1 ? kpiSparks.subjects : [0, activeSubjCount ?? 0]}
                  color="text-txt-1"
                />
                <DashboardKpiCard
                  label={t("dashboard.assistant.kpi.avgAttendance")}
                  value={weeklyAvg !== null ? `${weeklyAvg}%` : "—"}
                  sub={t("dashboard.assistant.kpi.weeklyAvg")}
                  spark={kpiSparks.attend.length > 1 ? kpiSparks.attend : [0, weeklyAvg ?? 0]}
                  color={weeklyAvg !== null && weeklyAvg < 65 ? "text-warn" : "text-txt-1"}
                  trend={weeklyAvg !== null ? { dir: weeklyAvg >= 65 ? "up" : "down", val: `${weeklyAvg}%` } : undefined}
                />
                <DashboardKpiCard
                  label={t("dashboard.assistant.kpi.riskStudents")}
                  value={String(uniqueAtRisk.length)}
                  sub={monthlyAvg !== null ? t("dashboard.assistant.kpi.monthlyAvg", { pct: monthlyAvg }) : undefined}
                  spark={kpiSparks.risk.length > 1 ? kpiSparks.risk : [0, uniqueAtRisk.length]}
                  color={uniqueAtRisk.length === 0 ? "text-good" : "text-warn"}
                  trend={uniqueAtRisk.length > 0 ? { dir: "up", val: `+${uniqueAtRisk.length}` } : { dir: "flat", val: "—" }}
                />
              </div>
            </section>

            {/* 03 · Attendance chart + subjects by attendance */}
            <section>
              <SectionHeader num="03" title={t("dashboard.assistant.sections.attendanceSubjects")} />
              <div className="grid grid-cols-1 lg:grid-cols-2 border border-border bg-border gap-px">
                <AttendanceChart reports={weeklyReports} />

                <div className="bg-ink-200 flex flex-col">
                  <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
                    <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
                      <Table size={16} />
                    </div>
                    <div>
                      <div className="font-display text-sm font-semibold text-txt-1">{t("dashboard.assistant.charts.subjectsByAttendance")}</div>
                      <div className="kicker mt-0.5 text-txt-3">{t("dashboard.assistant.charts.weeklyReport")}</div>
                    </div>
                  </div>
                  {subjectsSorted.length === 0 ? (
                    <div className="px-4.5 py-3.5">
                      <EmptyState icon={<Info size={24} />} message={t("dashboard.assistant.charts.noSubjectData")} />
                    </div>
                  ) : (
                    <>
                      <div className="grid border-b border-border px-4.5" style={{ gridTemplateColumns: "1fr 90px 60px" }}>
                        {[
                          { label: t("dashboard.assistant.charts.subjectCol"), align: "" },
                          { label: t("dashboard.assistant.charts.sessionsCol"), align: "text-right" },
                          { label: t("dashboard.assistant.charts.avgCol"), align: "text-right" },
                        ].map(({ label, align }) => (
                          <div key={label} className={`kicker text-txt-4 py-2 ${align}`}>{label}</div>
                        ))}
                      </div>
                      <div className="flex-1 px-4.5 pb-2">
                        {weeklyPaged.map((s) => (
                          <SubjectRow
                            key={s.subjectId}
                            name={s.subjectName}
                            code={s.subjectCode ?? ""}
                            terms={s.totalSessions}
                            pct={Math.round(s.avgAttendancePct)}
                            enrolled={s.enrolledCount}
                          />
                        ))}
                      </div>
                      <div className="px-4.5 pb-3">
                        <Pagination
                          page={weeklyPage}
                          totalPages={weeklyPageCount}
                          onChange={setWeeklyPage}
                          totalItems={subjectsSorted.length}
                          pageSize={PAGE_SIZE}
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* 04 · Monthly subject overview + At-risk students */}
            <section>
              <SectionHeader num="04" title={t("dashboard.assistant.sections.monthly")} />
              <div className="grid grid-cols-1 lg:grid-cols-2 border border-border bg-border gap-px">

                <div className="bg-ink-200 flex flex-col">
                  <div className="border-b border-border px-4.5 py-3.5 flex items-center gap-2.5">
                    <div className="grid size-8 shrink-0 place-items-center border border-border-hi bg-ink-300 text-primary-300">
                      <Table size={16} />
                    </div>
                    <div>
                      <div className="font-display text-sm font-semibold text-txt-1">{t("dashboard.assistant.charts.monthlyHeadline")}</div>
                      <div className="kicker mt-0.5 text-txt-3">{t("dashboard.assistant.charts.monthlyKicker")}</div>
                    </div>
                  </div>
                  {monthlyReports.length === 0 ? (
                    <div className="px-4.5 py-3.5">
                      <EmptyState icon={<Info size={24} />} message={t("dashboard.assistant.charts.noMonthly")} />
                    </div>
                  ) : (
                    <>
                      <div className="grid border-b border-border px-4.5" style={{ gridTemplateColumns: "1fr 90px 60px" }}>
                        {[
                          { label: t("dashboard.assistant.charts.subjectCol"), align: "" },
                          { label: t("dashboard.assistant.charts.sessionsCol"), align: "text-right" },
                          { label: t("dashboard.assistant.charts.avgCol"), align: "text-right" },
                        ].map(({ label, align }) => (
                          <div key={label} className={`kicker text-txt-4 py-2 ${align}`}>{label}</div>
                        ))}
                      </div>
                      <div className="flex-1 px-4.5 pb-2">
                        {monthlyPaged.map((r) => (
                          <SubjectRow
                            key={r.subjectId}
                            name={r.subjectName}
                            code={r.subjectCode ?? ""}
                            terms={r.totalSessions}
                            pct={Math.round(r.avgAttendancePct)}
                            enrolled={r.enrolledCount}
                            isAtRisk={r.studentsAtRisk.length > 0}
                          />
                        ))}
                      </div>
                      <div className="px-4.5 pb-3">
                        <Pagination
                          page={monthlyPage}
                          totalPages={monthlyPageCount}
                          onChange={setMonthlyPage}
                          totalItems={monthlyReports.length}
                          pageSize={PAGE_SIZE}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="bg-ink-200">
                  <AtRiskCard students={uniqueAtRisk} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
                </div>
              </div>
            </section>

            {/* 05 · O aplikaciji */}
            <section>
              <SectionHeader num="05" title={t("dashboard.assistant.sections.about")} />
              <AppInfoCard />
            </section>

          </div>
        </div>
      </Layout>

      {notifOpen && (
        <SendNotificationModal onClose={() => setNotifOpen(false)} />
      )}
    </>
  );
}
