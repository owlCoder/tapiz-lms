import { useState, useEffect } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { DashboardSkeleton } from "../../components/ui/feedback/Skeleton";
import { EmptyState } from "../../components/shared/EmptyState";
import { useWeeklyReport, useMonthlyReport } from "../../hooks/reports/useReportQueries";
import { useStudents } from "../../hooks/students/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../hooks/subjects/useSubjectQueries";
import { useAssistantProfile } from "../../hooks/profile/useProfileQueries";
import { useAuth } from "../../hooks/useAuth";
import { AtRiskCard } from "../../components/dashboard/card/AtRiskCard";
import { SystemStatusCard } from "../../components/dashboard/card/SystemStatusCard";
import { AttendanceChart } from "../../components/dashboard/charts/AttendanceChart";
import { DashKpi } from "../../components/dashboard/kpi/DashKpi";
import { MaintenancePanel } from "../../components/dashboard/maintenance/MaintenancePanel";
import { User, Clock, Users, Book, Alert, Activity, Info, CalendarMonth, CalendarWeek } from "../../components/icons";
import { UpdateCheckPage } from "../../components/shared/settings/UpdateSection";
import { AtRiskStudent } from "../../types/StatsRow";

function pad(n: number) { return String(n).padStart(2, "0"); }


export default function AssistantDashboard() {
  const { user } = useAuth();
  const { data: weeklyReport, isLoading: loadingWeekly } = useWeeklyReport();
  const { data: monthlyReport, isLoading: loadingMonthly } = useMonthlyReport();
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 200);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();
  const { data: profile } = useAssistantProfile();

  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Show full-page skeleton until all essential data is loaded
  const isLoading = loadingWeekly || loadingMonthly || loadingStudents || loadingSubjects;
  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // Data is ready – render actual dashboard
  const totalStudents = studentsPage?.total ?? null;
  const activeSubjCount = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;
  const weeklyReports = weeklyReport?.reports ?? [];
  const monthlyReports = monthlyReport?.reports ?? [];
  const weeklyTotalSessions = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);
  const weeklyAvg = weeklyReports.length ? Math.round(weeklyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / weeklyReports.length) : null;
  const monthlyAvg = monthlyReports.length ? Math.round(monthlyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / monthlyReports.length) : null;

  const uniqueAtRisk: AtRiskStudent[] = monthlyReports.flatMap((r) =>
    r.studentsAtRisk.map((s) => ({ ...s, subjectName: r.subjectName, subjectCode: r.subjectCode, threshold: r.absenceThreshold }))
  ).filter((s, i, arr) => arr.findIndex((x) => x.studentId === s.studentId) === i);

  const subjectOptions = monthlyReports.map((r) => ({ id: r.subjectId, name: r.subjectName }));
  const subjectsSorted = [...weeklyReports].sort((a, b) => b.avgAttendancePct - a.avgAttendancePct);
  const totalEnrolled = weeklyReports.reduce((s, r) => s + r.enrolledCount, 0);

  const dateStr = now.toLocaleDateString("sr-Latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const timeShort = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return (
    <Layout wide>
      <div className="space-y-5">
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title={profile ? `Dobrodošli, ${profile.firstName}` : "Pregled sistema"}
          subtitle={"Danas je " + dateStr}
          action={
            <div className="flex items-center gap-2 shrink-0">
              <Clock size={20} className="text-primary-600" />
              <span className="text-2xl sm:text-3xl font-mono font-semibold text-primary-600 whitespace-nowrap">
                <span className="hidden sm:inline">{timeStr}</span>
                <span className="sm:hidden">{timeShort}</span>
              </span>
            </div>
          }
          className="flex-row! justify-between! items-start!"
        />

        {/* KPI row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <DashKpi label="Registrovanih studenata" value={String(totalStudents ?? "—")} sub={totalEnrolled > 0 ? `${totalEnrolled} upisano aktivno` : undefined} color="text-primary-700" icon={<Users size={22} />} delay={0} />
          <DashKpi label="Aktivnih predmeta" value={String(activeSubjCount ?? "—")} sub={inactiveSubjCount > 0 ? `${inactiveSubjCount} neaktivnih` : "svi aktivni"} color="text-sky-600" icon={<Book size={22} />} delay={80} />
          <DashKpi label="Prosečno prisustvo (sed.)" value={weeklyAvg !== null ? `${weeklyAvg}%` : "—"} sub={weeklyTotalSessions > 0 ? `${weeklyTotalSessions} termina` : undefined} color={weeklyAvg !== null ? (weeklyAvg >= 80 ? "text-emerald-600" : weeklyAvg >= 65 ? "text-amber-600" : "text-red-500") : "text-gray-400"} icon={<Activity size={22} />} delay={160} />
          <DashKpi label="Studenti u riziku" value={String(uniqueAtRisk.length)} sub={monthlyAvg !== null ? `${monthlyAvg}% mesečni prosek` : undefined} color={uniqueAtRisk.length === 0 ? "text-emerald-600" : uniqueAtRisk.length <= 3 ? "text-amber-600" : "text-red-500"} icon={<Alert size={22} />} delay={240} />
        </div>

        {/* Chart + Top subjects */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <AttendanceChart reports={weeklyReports} />
          <div className="card lg:col-span-2">
            {/* Header with icon, title, and subtitle */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
                <CalendarWeek size={18} className="text-primary-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  Predmeti po prisustvu
                </h3>
                <p className="text-xs text-primary-600 mt-0.5">
                  Sedmični izveštaj, opadajuće od predmeta sa najviše prisustva
                </p>
              </div>
            </div>
            {subjectsSorted.length === 0 ? (
              <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Nema podataka o predmetima za ovaj period" />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {subjectsSorted.length === 0 ? (
                  <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Nema podataka o predmetima" />
                ) : (
                  subjectsSorted.map((s) => {
                    const p = Math.round(s.avgAttendancePct);
                    return (
                      <div key={s.subjectId} className="p-3 rounded-xl border bg-primary-50/5! border-primary-200 transition-all">
                        <div className="flex justify-between mb-2">
                          <div>
                            <p className="text-xs font-semibold text-gray-800 text-wrap">{s.subjectName}</p>
                            <p className="text-[10px] text-gray-400 font-mono">{s.subjectCode}</p>
                          </div>
                          <span className={`text-xs font-bold ${p >= 85 ? "text-emerald-600" : p >= 70 ? "text-amber-600" : "text-red-500"}`}>{p}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-2">
                          <div
                            className={`h-full rounded-full ${p >= 85 ? "bg-emerald-600" : p >= 70 ? "bg-amber-400" : "bg-red-500/70"}`}
                            style={{ width: `${p}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-gray-600">
                          <span>{s.enrolledCount} studenata</span>
                          <span>{s.totalSessions} termina</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        </div>

        {/* At-risk + System status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AtRiskCard students={uniqueAtRisk} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
          <SystemStatusCard />
        </div>

        {/* Monthly overview + Maintenance + Update check */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="card lg:col-span-2">
            {/* Header with icon, title, and subtitle */}
            <div className="flex items-center gap-3 mb-5">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
                <CalendarMonth size={18} className="text-primary-600" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-gray-900">
                  Mesečni pregled predmeta
                </h3>
                <p className="text-xs text-primary-600 mt-0.5">
                  Statistike prisustva po predmetima za tekući mesec
                </p>
              </div>
            </div>
            {monthlyReports.length === 0 ? (
              <EmptyState message="Nema mesečnih podataka." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {monthlyReports.map((r) => {
                  const p = Math.round(r.avgAttendancePct);
                  return (
                    <div key={r.subjectId} className="p-3 rounded-xl border bg-primary-50/5! border-primary-200 transition-all">
                      <div className="flex justify-between mb-2">
                        <div>
                          <p className="text-xs font-semibold text-gray-800 text-wrap">{r.subjectName}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{r.subjectCode}</p>
                        </div>
                        <span className={`text-xs font-bold ${p >= 85 ? "text-emerald-600" : p >= 70 ? "text-amber-600" : "text-red-500"}`}>{p}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-2">
                        <div className={`h-full rounded-full ${p >= 85 ? "bg-emerald-600" : p >= 70 ? "bg-amber-400" : "bg-red-500/70"}`} style={{ width: `${p}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-600">
                        <span>{r.enrolledCount} studenata</span>
                        <span>{r.totalSessions} termina</span>
                        {r.studentsAtRisk.length > 0 && <span className="text-red-600 font-medium">{r.studentsAtRisk.length} u riziku</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {user && <MaintenancePanel userId={user.sub ?? 0} />}
          <UpdateCheckPage />
        </div>
      </div>
    </Layout>
  );
}