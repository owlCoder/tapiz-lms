import { useState, useEffect } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { Skeleton, SkeletonKpiCard } from "../../components/ui/feedback/Skeleton";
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
import { User, Clock, Users, Book, Alert, Activity } from "../../components/icons";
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
        {/* Header – no skeleton, always visible */}
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title={profile ? `Dobrodošli, ${profile.firstName}` : "Pregled sistema"}
          subtitle={dateStr}
          action={
            <div className="flex items-center gap-1.5">
              <Clock size={16} className="text-primary-500" />
              <span className="text-xl sm:text-2xl font-mono font-semibold text-gray-800">
                <span className="hidden sm:inline">{timeStr}</span><span className="sm:hidden">{timeShort}</span>
              </span>
            </div>
          }
        />

        {/* KPI row – each DashKpi shows its own skeleton when value === null */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <DashKpi label="Registrovanih studenata" value={loadingStudents ? null : String(totalStudents ?? "—")} sub={totalEnrolled > 0 ? `${totalEnrolled} upisano aktivno` : undefined} color="text-primary-700" icon={<Users size={22} />} delay={0} />
          <DashKpi label="Aktivnih predmeta" value={loadingSubjects ? null : String(activeSubjCount ?? "—")} sub={inactiveSubjCount > 0 ? `${inactiveSubjCount} neaktivnih` : "svi aktivni"} color="text-sky-600" icon={<Book size={22} />} delay={80} />
          <DashKpi label="Prosečno prisustvo (sed.)" value={loadingWeekly ? null : weeklyAvg !== null ? `${weeklyAvg}%` : "—"} sub={weeklyTotalSessions > 0 ? `${weeklyTotalSessions} termina` : undefined} color={weeklyAvg !== null ? (weeklyAvg >= 80 ? "text-emerald-600" : weeklyAvg >= 65 ? "text-amber-600" : "text-red-500") : "text-gray-400"} icon={<Activity size={22} />} delay={160} />
          <DashKpi label="Studenti u riziku" value={loadingMonthly ? null : String(uniqueAtRisk.length)} sub={monthlyAvg !== null ? `${monthlyAvg}% mesečni prosek` : undefined} color={uniqueAtRisk.length === 0 ? "text-emerald-600" : uniqueAtRisk.length <= 3 ? "text-amber-600" : "text-red-500"} icon={<Alert size={22} />} delay={240} />
        </div>

        {/* Chart + Top subjects */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* AttendanceChart has its own skeleton inside (SkeletonChart) */}
          <AttendanceChart reports={weeklyReports} loading={loadingWeekly} />

          {/* Top subjects – custom skeleton when loadingWeekly */}
          <div className="card lg:col-span-2">
            <SectionTitle>Predmeti po prisustvu</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">Sedmični izveštaj — rangirano od najboljeg prisustva</p>
            {loadingWeekly ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-9 w-full rounded-lg" />)}
              </div>
            ) : subjectsSorted.length === 0 ? (
              <EmptyState message="Nema izveštaja za ovaj period." />
            ) : (
              <div className="space-y-3">
                {subjectsSorted.slice(0, 6).map((s, i) => (
                  <div key={s.subjectId} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-300 w-4 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-medium text-gray-800 truncate">{s.subjectName}</span>
                        <span className="text-xs font-bold text-gray-700 ml-2 shrink-0">{Math.round(s.avgAttendancePct)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div className={`h-full rounded-full ${s.avgAttendancePct >= 85 ? "bg-emerald-400" : s.avgAttendancePct >= 70 ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${s.avgAttendancePct}%` }} />
                      </div>
                    </div>
                    <div className="flex gap-3 shrink-0 text-[10px] text-gray-400">
                      <span>{s.enrolledCount} st.</span>
                      <span>{s.totalSessions} ter.</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* At-risk + System status – both have internal skeletons */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AtRiskCard students={uniqueAtRisk} loading={loadingMonthly} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
          <SystemStatusCard />
        </div>

        {/* Monthly overview + Maintenance + Update check */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="card lg:col-span-2">
            <SectionTitle>Mesečni pregled predmeta</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">Statistike prisustva po predmetima za tekući mesec</p>
            {loadingMonthly ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[...Array(4)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
              </div>
            ) : monthlyReports.length === 0 ? (
              <EmptyState message="Nema mesečnih podataka." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {monthlyReports.map((r) => {
                  const p = Math.round(r.avgAttendancePct);
                  return (
                    <div key={r.subjectId} className="p-3 rounded-xl border border-gray-100 bg-gray-50 hover:border-primary-200 transition-all">
                      <div className="flex justify-between mb-2">
                        <div>
                          <p className="text-xs font-semibold text-gray-800 truncate">{r.subjectName}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{r.subjectCode}</p>
                        </div>
                        <span className={`text-xs font-bold ${p >= 85 ? "text-emerald-600" : p >= 70 ? "text-amber-600" : "text-red-500"}`}>{p}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-2">
                        <div className={`h-full rounded-full ${p >= 85 ? "bg-emerald-400" : p >= 70 ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${p}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-400">
                        <span>{r.enrolledCount} studenata</span>
                        <span>{r.totalSessions} termina</span>
                        {r.studentsAtRisk.length > 0 && <span className="text-red-500 font-medium">{r.studentsAtRisk.length} u riziku</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {/* MaintenancePanel – no async data, no skeleton needed */}
          {user && <MaintenancePanel userId={user.sub ?? 0} />}
          {/* UpdateCheckPage – manages its own loading state internally */}
          <UpdateCheckPage />
        </div>
      </div>
    </Layout>
  );
}