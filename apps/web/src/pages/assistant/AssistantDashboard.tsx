// Dashboard za asistenta — stvarni podaci, konzistentan stil sa ostatkom aplikacije
import { useState, useEffect } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { Skeleton, SkeletonKpiCard, SkeletonChart } from "../../components/ui/feedback/Skeleton";
import { EmptyState } from "../../components/shared/EmptyState";
import { StatusModal } from "../../components/ui/healthcheck/StatusModal";
import { useWeeklyReport, useMonthlyReport } from "../../hooks/reports/useReportQueries";
import { useStudents } from "../../hooks/students/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../hooks/subjects/useSubjectQueries";
import { useAssistantProfile } from "../../hooks/profile/useProfileQueries";
import {
  CheckCircle, Alert, Database, Activity,
  BarChart,
  Clock, Cpu, HardDrive,
} from "../../components/icons";
import apiClient from "../../services/apiClient";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface HealthData {
  status: "healthy" | "unhealthy";
  uptime: number;
  version: string;
  environment: string;
  service: string;
  node: { version: string; platform: string; arch: string };
  database: {
    status: string;
    latency_ms: number | null;
    pool: { total: number; active: number };
  };
  memory: { rss_mb: number; heap_used_mb: number; heap_total_mb: number; external_mb: number };
  system: {
    cpu_load_avg: number[];
    total_memory_mb: number;
    free_memory_mb: number;
    memory_usage_percent: number;
  };
  timestamp: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Status Sistema Card
// ─────────────────────────────────────────────────────────────────────────────

function SystemStatusCard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchHealth = () => {
    setLoading(true);
    apiClient
      .get<HealthData>("/health")
      .then((r) => {
        setHealth(r.data);
        setLastRefresh(new Date());
      })
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 120_000);
    return () => clearInterval(interval);
  }, []);

  const ok = health?.status === "healthy";
  const memPct = health
    ? Math.round((health.memory.heap_used_mb / health.memory.heap_total_mb) * 100)
    : 0;
  const sysPct = health?.system.memory_usage_percent ?? 0;
  const cpuLoad = health?.system.cpu_load_avg[0] ?? 0;

  const dbOk = health?.database.status === "connected";

  return (
    <>
      <div
        className="card space-y-4"
        style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity size={16} className="text-primary-600" />
            <h3 className="text-sm font-semibold text-gray-800">Status sistema</h3>
          </div>
          <div className="flex items-center gap-2">
            {lastRefresh && (
              <span className="text-[10px] text-gray-400 hidden sm:block">
                {lastRefresh.toLocaleTimeString("sr-Latn")}
              </span>
            )}
            <button
              onClick={() => setModalOpen(true)}
              className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors"
            >
              Detalji →
            </button>
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
              <Skeleton className="h-16 rounded-lg" />
            </div>
          </div>
        ) : health === null ? (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50 border border-red-100">
            <Alert size={18} className="text-red-600 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-red-700">Server nije dostupan</p>
              <p className="text-[10px] text-red-500 mt-0.5">Proverite internet konekciju</p>
            </div>
            <button
              onClick={fetchHealth}
              className="ml-auto text-xs text-red-600 hover:underline shrink-0"
            >
              Pokusaj ponovo
            </button>
          </div>
        ) : (
          <>
            {/* Overall status */}
            <div
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${
                ok
                  ? "bg-emerald-50 border-emerald-100"
                  : "bg-amber-50 border-amber-100"
              }`}
            >
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    ok ? "bg-emerald-400" : "bg-amber-400"
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    ok ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
              </span>
              {ok ? (
                <CheckCircle size={14} className="text-emerald-600" />
              ) : (
                <Alert size={14} className="text-amber-600" />
              )}
              <div className="flex-1">
                <p className={`text-xs font-semibold ${ok ? "text-emerald-700" : "text-amber-700"}`}>
                  {ok ? "Svi sistemi rade ispravno" : "Prisutni problemi"}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {health.service} · {health.environment} · v{health.version}
                </p>
              </div>
            </div>

            {/* Metrics grid */}
            <div className="grid grid-cols-2 gap-2">
              {/* Baza */}
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Database size={12} className="text-gray-400" />
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                    Baza podataka
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      dbOk ? "bg-emerald-500" : "bg-red-500"
                    }`}
                  />
                  <p
                    className={`text-xs font-semibold ${
                      dbOk ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {dbOk ? "Povezano" : health.database.status}
                  </p>
                </div>
                {health.database.latency_ms !== null && (
                  <p className="text-[10px] text-gray-400 font-mono">
                    {health.database.latency_ms} ms latencija
                  </p>
                )}
                {health.database.pool.total > 0 && (
                  <p className="text-[10px] text-gray-400">
                    Pool: {health.database.pool.active}/{health.database.pool.total} aktivnih
                  </p>
                )}
              </div>

              {/* Uptime / Server */}
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Clock size={12} className="text-gray-400" />
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                    Uptime
                  </span>
                </div>
                <p className="text-xs font-semibold text-gray-700 font-mono">
                  {formatUptime(health.uptime)}
                </p>
                <p className="text-[10px] text-gray-400">
                  Node {health.node.version}
                </p>
                <p className="text-[10px] text-gray-400">
                  {health.node.platform}/{health.node.arch}
                </p>
              </div>

              {/* Heap memorija */}
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <HardDrive size={12} className="text-gray-400" />
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                    Heap memorija
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      memPct > 80
                        ? "bg-red-400"
                        : memPct > 60
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                    }`}
                    style={{ width: `${memPct}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-500 font-mono">
                  {health.memory.heap_used_mb}/{health.memory.heap_total_mb} MB ({memPct}%)
                </p>
                <p className="text-[10px] text-gray-400">
                  RSS: {health.memory.rss_mb} MB
                </p>
              </div>

              {/* CPU / Sistem */}
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Cpu size={12} className="text-gray-400" />
                  <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">
                    CPU / Sistem
                  </span>
                </div>
                <p
                  className={`text-xs font-semibold font-mono ${
                    cpuLoad > 2
                      ? "text-red-600"
                      : cpuLoad > 1
                      ? "text-amber-600"
                      : "text-emerald-600"
                  }`}
                >
                  {cpuLoad.toFixed(2)} load (1m)
                </p>
                <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      sysPct > 80
                        ? "bg-red-400"
                        : sysPct > 60
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                    }`}
                    style={{ width: `${sysPct}%` }}
                  />
                </div>
                <p className="text-[10px] text-gray-400">
                  Mem: {sysPct}% · {health.system.free_memory_mb} MB slobodno
                </p>
              </div>
            </div>

            {/* Timestamp */}
            <p className="text-[10px] text-gray-400 text-right">
              Poslednje azuriranje: {new Date(health.timestamp).toLocaleTimeString("sr-Latn")}
            </p>
          </>
        )}
      </div>
      <StatusModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// KPI Card (consistent with analytics KpiCard style)
// ─────────────────────────────────────────────────────────────────────────────

function DashKpi({
  label,
  value,
  sub,
  color,
  delay = 0,
}: {
  label: string;
  value: string | null;
  sub?: string;
  color: string;
  delay?: number;
}) {
  return (
    <div
      className="card card-hover text-center py-5"
      style={{ animation: "var(--animate-count-up)", animationDelay: `${delay}ms` }}
    >
      {value === null ? (
        <div className="h-9 w-16 mx-auto mb-1 skeleton rounded-lg" />
      ) : (
        <p className={`text-3xl font-bold ${color}`}>{value}</p>
      )}
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      <p className="text-xs text-gray-700 mt-2 uppercase tracking-wider font-medium">{label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard
// ─────────────────────────────────────────────────────────────────────────────

export default function AssistantDashboard() {
  const { data: weeklyReport, isLoading: loadingWeekly } = useWeeklyReport();
  const { data: monthlyReport, isLoading: loadingMonthly } = useMonthlyReport();
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 200);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();
  const { data: profile } = useAssistantProfile();

  // ── Derived stats ──
  const totalStudents = studentsPage?.total ?? null;
  const activeSubjCount = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;

  const weeklyReports = weeklyReport?.reports ?? [];
  const monthlyReports = monthlyReport?.reports ?? [];

  const weeklyTotalSessions = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);

  const weeklyAvg =
    weeklyReports.length > 0
      ? Math.round(
          weeklyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / weeklyReports.length
        )
      : null;

  const monthlyAvg =
    monthlyReports.length > 0
      ? Math.round(
          monthlyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / monthlyReports.length
        )
      : null;

  // Students at risk — deduplicated across subjects from monthly report
  const allAtRiskMonthly = monthlyReports.flatMap((r) =>
    r.studentsAtRisk.map((s) => ({
      ...s,
      subjectName: r.subjectName,
      subjectCode: r.subjectCode,
      threshold: r.absenceThreshold,
    }))
  );
  const uniqueAtRisk = allAtRiskMonthly.filter(
    (s, i, arr) => arr.findIndex((x) => x.studentId === s.studentId) === i
  );

  // Subjects sorted by avg attendance
  const subjectsSorted = [...weeklyReports].sort(
    (a, b) => b.avgAttendancePct - a.avgAttendancePct
  );

  // Total enrolled across all active subjects
  const totalEnrolled = weeklyReports.reduce((s, r) => s + r.enrolledCount, 0);

  // Session attendance for bar chart — last 7 from weekly
  const chartSessions = weeklyReports
    .flatMap((r) => r.sessionAttendance)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-7);

  const maxChartPct = Math.max(...chartSessions.map((s) => s.pct), 1);

  const dateStr = new Date().toLocaleDateString("sr-Latn", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // ── Render ──
  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        {/* Page header */}
        <PageHeader
          title={profile ? `Dobrodosli, ${profile.firstName}` : "Pregled sistema"}
          subtitle={dateStr}
          icon={<BarChart size={18} className="text-primary-600 mt-0.5" />}
        />

        {/* ── KPI Row ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <DashKpi
            label="Registrovanih studenata"
            value={loadingStudents ? null : String(totalStudents ?? "—")}
            sub={totalEnrolled > 0 ? `${totalEnrolled} upisano aktivno` : undefined}
            color="text-primary-700"
            delay={0}
          />
          <DashKpi
            label="Aktivnih predmeta"
            value={loadingSubjects ? null : String(activeSubjCount ?? "—")}
            sub={inactiveSubjCount > 0 ? `${inactiveSubjCount} neaktivnih` : "svi aktivni"}
            color="text-sky-600"
            delay={80}
          />
          <DashKpi
            label="Prosecno prisustvo (sed.)"
            value={loadingWeekly ? null : weeklyAvg !== null ? `${weeklyAvg}%` : "—"}
            sub={weeklyTotalSessions > 0 ? `${weeklyTotalSessions} termina` : undefined}
            color={
              weeklyAvg !== null
                ? weeklyAvg >= 80
                  ? "text-emerald-600"
                  : weeklyAvg >= 65
                  ? "text-amber-600"
                  : "text-red-500"
                : "text-gray-400"
            }
            delay={160}
          />
          <DashKpi
            label="Studenti u riziku"
            value={loadingMonthly ? null : String(uniqueAtRisk.length)}
            sub={monthlyAvg !== null ? `${monthlyAvg}% mesecni prosek` : undefined}
            color={
              uniqueAtRisk.length === 0
                ? "text-emerald-600"
                : uniqueAtRisk.length <= 3
                ? "text-amber-600"
                : "text-red-500"
            }
            delay={240}
          />
        </div>

        {/* ── Chart + Top subjects ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Bar chart */}
          <div
            className="card lg:col-span-2"
            style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}
          >
            <SectionTitle>Prisustvo po terminima</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">
              Poslednjih {chartSessions.length} evidentiranih termina — sedmicni izvestaj
            </p>

            {loadingWeekly ? (
              <SkeletonChart height="h-40" />
            ) : chartSessions.length === 0 ? (
              <EmptyState message="Nema podataka za ovaj period." />
            ) : (
              <>
                <div className="flex items-end gap-1.5 h-40">
                  {chartSessions.map((s, i) => (
                    <div key={i} className="flex flex-col items-center flex-1 gap-1">
                      <span className="text-[10px] font-semibold text-gray-500">
                        {Math.round(s.pct)}%
                      </span>
                      <div
                        className="relative w-full flex items-end rounded-t-sm overflow-hidden"
                        style={{ height: "90px" }}
                      >
                        <div
                          className="w-full bg-primary-400 hover:bg-primary-500 transition-colors duration-200 cursor-default rounded-t-sm"
                          style={{
                            height: `${(s.pct / maxChartPct) * 90}px`,
                            animation: "var(--animate-fade-in-up)",
                            animationDelay: `${100 + i * 50}ms`,
                          }}
                          title={`Termin ${s.sessionNumber}: ${Math.round(s.pct)}% (${s.count} prisutnih)`}
                        />
                      </div>
                      <span className="text-[9px] text-gray-400">T{s.sessionNumber}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-gray-100 flex justify-between text-xs text-gray-500">
                  <span>
                    Prosek:{" "}
                    <strong className="text-gray-700">{weeklyAvg ?? "—"}%</strong>
                  </span>
                  <span>
                    Termina:{" "}
                    <strong className="text-gray-700">{weeklyTotalSessions}</strong>
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Top subjects */}
          <div
            className="card lg:col-span-3"
            style={{ animation: "var(--animate-fade-in-up)", animationDelay: "120ms" }}
          >
            <SectionTitle>Predmeti po prisustvu</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">
              Sedmicni izvestaj — rangirano od najboljeg prisustva
            </p>

            {loadingWeekly ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-9 w-full rounded-lg" />
                ))}
              </div>
            ) : subjectsSorted.length === 0 ? (
              <EmptyState message="Nema izvestaja za ovaj period." />
            ) : (
              <div className="space-y-3">
                {subjectsSorted.slice(0, 6).map((s, i) => (
                  <div
                    key={s.subjectId}
                    className="flex items-center gap-3"
                    style={{
                      animation: "var(--animate-fade-in)",
                      animationDelay: `${150 + i * 40}ms`,
                    }}
                  >
                    <span className="text-xs font-bold text-gray-300 w-4 text-right shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-medium text-gray-800 truncate">
                          {s.subjectName}
                        </span>
                        <span className="text-xs font-bold text-gray-700 ml-2 shrink-0">
                          {Math.round(s.avgAttendancePct)}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            s.avgAttendancePct >= 85
                              ? "bg-emerald-400"
                              : s.avgAttendancePct >= 70
                              ? "bg-amber-400"
                              : "bg-red-400"
                          }`}
                          style={{
                            width: `${s.avgAttendancePct}%`,
                            animation: "var(--animate-progress-fill)",
                            animationDelay: `${200 + i * 50}ms`,
                          }}
                        />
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

        {/* ── At-risk + System status ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* At-risk students */}
          <div
            className="card"
            style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}
          >
            <div className="flex items-center justify-between mb-1">
              <SectionTitle>Studenti u riziku</SectionTitle>
              {!loadingMonthly && uniqueAtRisk.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-600">
                  {uniqueAtRisk.length} studenata
                </span>
              )}
            </div>
            <p className="text-xs text-primary-600 mb-4">
              Ispod praga prisustva — mesecni izvestaj
            </p>

            {loadingMonthly ? (
              <div className="space-y-2">
                {[...Array(4)].map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-xl" />
                ))}
              </div>
            ) : uniqueAtRisk.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
                <CheckCircle size={32} className="text-emerald-400" />
                <p className="text-xs font-semibold text-gray-600">
                  Nema studenata u riziku
                </p>
                <p className="text-[11px] text-gray-400">
                  Svi studenti su u okviru praga prisustva
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {uniqueAtRisk.slice(0, 5).map((s, i) => (
                  <div
                    key={`${s.studentId}-${i}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-100"
                    style={{
                      animation: "var(--animate-fade-in-up)",
                      animationDelay: `${200 + i * 50}ms`,
                    }}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">
                        {s.firstName} {s.lastName}
                      </p>
                      <p className="text-[10px] text-gray-500 truncate mt-0.5">
                        {s.subjectName} · {s.attended}/{s.totalSessions} termina
                      </p>
                    </div>
                    <div className="text-right shrink-0 ml-3">
                      <p className="text-sm font-bold text-red-600">
                        {Math.round(s.attendancePct)}%
                      </p>
                      <p className="text-[10px] text-gray-400">
                        jos {s.remainingAllowed} dozvoljeno
                      </p>
                    </div>
                  </div>
                ))}
                {uniqueAtRisk.length > 5 && (
                  <p className="text-[10px] text-gray-400 text-center pt-1">
                    + jos {uniqueAtRisk.length - 5} studenata u riziku
                  </p>
                )}
              </div>
            )}
          </div>

          {/* System status */}
          <SystemStatusCard />
        </div>

        {/* ── Monthly overview row ── */}
        <div
          className="card"
          style={{ animation: "var(--animate-fade-in-up)", animationDelay: "260ms" }}
        >
          <SectionTitle>Mesecni pregled predmeta</SectionTitle>
          <p className="text-xs text-primary-600 mb-4">
            Statistike prisustva po predmetima za tekuci mesec
          </p>

          {loadingMonthly ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {[...Array(4)].map((_, i) => (
                <SkeletonKpiCard key={i} delay={i * 60} />
              ))}
            </div>
          ) : monthlyReports.length === 0 ? (
            <EmptyState message="Nema mesecnih podataka." />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {monthlyReports.map((r, i) => {
                const pct = Math.round(r.avgAttendancePct);
                const riskCount = r.studentsAtRisk.length;
                return (
                  <div
                    key={r.subjectId}
                    className="p-3 rounded-xl border border-gray-100 bg-gray-50 hover:border-primary-200 hover:bg-primary-50/30 transition-all duration-150"
                    style={{
                      animation: "var(--animate-fade-in-up)",
                      animationDelay: `${i * 40}ms`,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-800 truncate">
                          {r.subjectName}
                        </p>
                        <p className="text-[10px] text-gray-400 mt-0.5 font-mono">
                          {r.subjectCode}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          pct >= 85
                            ? "text-emerald-600"
                            : pct >= 70
                            ? "text-amber-600"
                            : "text-red-500"
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-2">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 85
                            ? "bg-emerald-400"
                            : pct >= 70
                            ? "bg-amber-400"
                            : "bg-red-400"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>{r.enrolledCount} studenata</span>
                      <span>{r.totalSessions} termina</span>
                      {riskCount > 0 && (
                        <span className="text-red-500 font-medium">{riskCount} u riziku</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}