// Assistant Dashboard — real data, mobile-first, maintenance mode, per-subject chart filter.
import { useState, useEffect, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { Skeleton, SkeletonKpiCard, SkeletonChart } from "../../components/ui/feedback/Skeleton";
import { EmptyState } from "../../components/shared/EmptyState";
import { Pagination } from "../../components/shared/Pagination";
import { useWeeklyReport, useMonthlyReport } from "../../hooks/reports/useReportQueries";
import { useStudents } from "../../hooks/students/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../hooks/subjects/useSubjectQueries";
import { useAssistantProfile } from "../../hooks/profile/useProfileQueries";
import { useAuth } from "../../hooks/useAuth";
import {
  CheckCircle, Alert, Database, Activity,
  Users, Book, Clock, Cpu, HardDrive, Trophy,
  User, X,
} from "../../components/icons";
import apiClient from "../../services/apiClient";
import type { SubjectReport } from "../../models/reports/SubjectReport";
import { useMaintenance } from "../../hooks/maintance/useMaintanceHook";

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

type AtRiskStudent = {
  studentId: number;
  firstName: string;
  lastName: string;
  subjectName: string;
  subjectCode: string;
  attended: number;
  totalSessions: number;
  attendancePct: number;
  remainingAllowed: number;
  threshold: number;
};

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

function pad(n: number) { return String(n).padStart(2, "0"); }

// ─────────────────────────────────────────────────────────────────────────────
// Maintenance Mode Panel
// ─────────────────────────────────────────────────────────────────────────────

function MaintenancePanel({ userId }: { userId: number }) {
  const { isActive, expiresAt, start, stop } = useMaintenance();
  const [duration, setDuration] = useState(15);
  const [confirm, setConfirm] = useState(false);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!isActive || !expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [isActive, expiresAt]);

  const remM = Math.floor(remaining / 60_000);
  const remS = Math.floor((remaining % 60_000) / 1000);

  return (
    <div
      className={`card border-2 transition-colors ${isActive ? "border-amber-300 bg-amber-50/40" : "border-gray-100"}`}
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: "300ms" }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {isActive ? (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
            </span>
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-gray-300 shrink-0" />
          )}
          <h3 className="text-sm font-semibold text-gray-800">Maintenance Mode</h3>
        </div>
        {isActive && (
          <span className="text-xs font-mono font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-lg">
            {pad(remM)}:{pad(remS)}
          </span>
        )}
      </div>

      {isActive ? (
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200">
            <Alert size={16} className="text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-amber-800">Sistem je u maintenance modu</p>
              <p className="text-[11px] text-amber-600 mt-0.5">
                Svi korisnici osim vas vide stranicu za nadogradnju sistema.
              </p>
            </div>
          </div>
          <button
            onClick={stop}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
          >
            <X size={14} />
            Zaustavi maintenance mode
          </button>
        </div>
      ) : confirm ? (
        <div className="space-y-3">
          <p className="text-xs text-gray-600">
            Potvrdite pokretanje maintenance moda u trajanju od{" "}
            <strong>{duration} min</strong>. Svi studenti i ostali korisnici biće odjavljeni.
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => { start(duration, userId); setConfirm(false); }}
              className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
            >
              Potvrdi
            </button>
            <button
              onClick={() => setConfirm(false)}
              className="flex-1 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition-colors"
            >
              Otkaži
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Pokretanjem maintenance moda svi korisnici (studenti) će videti stranicu "Sistem u nadogradnji". Vi ćete i dalje imati normalan pristup.
          </p>
          <div>
            <label className="block text-[10px] font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
              Trajanje (minuta)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={1}
                max={60}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="flex-1 accent-primary-600"
              />
              <span className="text-sm font-bold text-primary-700 w-10 text-right tabular-nums">
                {duration}m
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-gray-300 mt-0.5 px-0.5">
              <span>1 min</span>
              <span>60 min</span>
            </div>
          </div>
          <button
            onClick={() => setConfirm(true)}
            className="w-full py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors"
          >
            Pokreni maintenance mode
          </button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// System Status Card — polls /health every 2 min
// ─────────────────────────────────────────────────────────────────────────────

function SystemStatusCard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const fetchHealth = () => {
    setLoading(true);
    apiClient
      .get<HealthData>("/health")
      .then((r) => { setHealth(r.data); setLastRefresh(new Date()); })
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHealth();
    const id = setInterval(fetchHealth, 120_000);
    return () => clearInterval(id);
  }, []);

  const ok = health?.status === "healthy";
  const memPct = health ? Math.round((health.memory.heap_used_mb / health.memory.heap_total_mb) * 100) : 0;
  const sysPct = health?.system.memory_usage_percent ?? 0;
  const cpuLoad = health?.system.cpu_load_avg[0] ?? 0;
  const dbOk = health?.database.status === "connected";

  return (
    <div
      className="card space-y-4"
      style={{ animation: "var(--animate-fade-in-up)", animationDelay: "220ms" }}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-primary-600" />
          <h3 className="text-sm font-semibold text-gray-800">Status sistema</h3>
        </div>
        {lastRefresh && (
          <span className="text-[10px] text-gray-400 hidden sm:block">
            {lastRefresh.toLocaleTimeString("sr-Latn")}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <div className="grid grid-cols-2 gap-2">
            {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16 rounded-lg" />)}
          </div>
        </div>
      ) : health === null ? (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-red-50 border border-red-100">
          <Alert size={18} className="text-red-600 shrink-0" />
          <div>
            <p className="text-xs font-semibold text-red-700">Server nije dostupan</p>
            <p className="text-[10px] text-red-500 mt-0.5">Proverite internet konekciju</p>
          </div>
          <button onClick={fetchHealth} className="ml-auto text-xs text-red-600 hover:underline shrink-0">
            Pokušaj ponovo
          </button>
        </div>
      ) : (
        <>
          <div className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${ok ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"}`}>
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${ok ? "bg-emerald-400" : "bg-amber-400"}`} />
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${ok ? "bg-emerald-500" : "bg-amber-500"}`} />
            </span>
            {ok ? <CheckCircle size={14} className="text-emerald-600" /> : <Alert size={14} className="text-amber-600" />}
            <div className="flex-1">
              <p className={`text-xs font-semibold ${ok ? "text-emerald-700" : "text-amber-700"}`}>
                {ok ? "Svi sistemi rade ispravno" : "Prisutni problemi"}
              </p>
              <p className="text-[10px] text-gray-400 mt-0.5">
                {health.service} · {health.environment} · v{health.version}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* DB */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
              <div className="flex items-center gap-1.5">
                <Database size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Baza podataka</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dbOk ? "bg-emerald-500" : "bg-red-500"}`} />
                <p className={`text-xs font-semibold ${dbOk ? "text-emerald-700" : "text-red-600"}`}>
                  {dbOk ? "Povezano" : health.database.status}
                </p>
              </div>
              {health.database.latency_ms !== null && (
                <p className="text-[10px] text-gray-400 font-mono">{health.database.latency_ms} ms latencija</p>
              )}
              {health.database.pool.total > 0 && (
                <p className="text-[10px] text-gray-400">Pool: {health.database.pool.active}/{health.database.pool.total} aktivnih</p>
              )}
            </div>
            {/* Uptime */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
              <div className="flex items-center gap-1.5">
                <Clock size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Uptime</span>
              </div>
              <p className="text-xs font-semibold text-gray-700 font-mono">{formatUptime(health.uptime)}</p>
              <p className="text-[10px] text-gray-400">Node {health.node.version}</p>
              <p className="text-[10px] text-gray-400">{health.node.platform}/{health.node.arch}</p>
            </div>
            {/* Heap */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <HardDrive size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Heap memorija</span>
              </div>
              <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${memPct > 80 ? "bg-red-400" : memPct > 60 ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${memPct}%` }} />
              </div>
              <p className="text-[10px] text-gray-500 font-mono">{health.memory.heap_used_mb}/{health.memory.heap_total_mb} MB ({memPct}%)</p>
              <p className="text-[10px] text-gray-400">RSS: {health.memory.rss_mb} MB</p>
            </div>
            {/* CPU */}
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Cpu size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">CPU / Sistem</span>
              </div>
              <p className={`text-xs font-semibold font-mono ${cpuLoad > 2 ? "text-red-600" : cpuLoad > 1 ? "text-amber-600" : "text-emerald-600"}`}>
                {cpuLoad.toFixed(2)} load (1m)
              </p>
              <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all duration-500 ${sysPct > 80 ? "bg-red-400" : sysPct > 60 ? "bg-amber-400" : "bg-emerald-400"}`} style={{ width: `${sysPct}%` }} />
              </div>
              <p className="text-[10px] text-gray-400">Mem: {sysPct}% · {health.system.free_memory_mb} MB slobodno</p>
            </div>
          </div>

          <p className="text-[10px] text-gray-400 text-right">
            Poslednje ažuriranje: {new Date(health.timestamp).toLocaleTimeString("sr-Latn")}
          </p>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// KPI Card
// ─────────────────────────────────────────────────────────────────────────────

function DashKpi({ label, value, sub, color, icon, delay = 0 }: {
  label: string; value: string | null; sub?: string;
  color: string; icon: React.ReactNode; delay?: number;
}) {
  return (
    <div className="card card-hover text-center py-5" style={{ animation: "var(--animate-count-up)", animationDelay: `${delay}ms` }}>
      <div className={`flex justify-center mb-2 ${color} opacity-60`}>{icon}</div>
      {value === null
        ? <div className="h-9 w-16 mx-auto mb-1 skeleton rounded-lg" />
        : <p className={`text-3xl font-bold ${color}`}>{value}</p>
      }
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      <p className="text-xs text-gray-700 mt-2 uppercase tracking-wider font-medium">{label}</p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bar Chart — per-subject + session-type filter
// ─────────────────────────────────────────────────────────────────────────────

function AttendanceChart({ reports, loading }: { reports: SubjectReport[]; loading: boolean }) {
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | "all">("all");
  const [selectedType, setSelectedType] = useState<string | "all">("all");

  // Build session list from selected subject(s)
  const allSessions = useMemo(() => {
    const src = selectedSubjectId === "all" ? reports : reports.filter((r) => r.subjectId === selectedSubjectId);
    return src
      .flatMap((r) => r.sessionAttendance)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [reports, selectedSubjectId]);

  // Available session types for the selected subject(s)
  const availableTypes = useMemo(() => {
    const types = new Set(allSessions.map((s) => s.sessionType).filter(Boolean) as string[]);
    return Array.from(types);
  }, [allSessions]);

  const filtered = useMemo(() => {
    let s = allSessions;
    if (selectedType !== "all") s = s.filter((x) => x.sessionType === selectedType);
    return s.slice(-10);
  }, [allSessions, selectedType]);

  const maxPct = Math.max(...filtered.map((s) => s.pct), 1);

  // Reset type filter when subject changes
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSelectedType("all"); }, [selectedSubjectId]);

  return (
    <div className="card lg:col-span-2" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
      <SectionTitle>Prisustvo po terminima</SectionTitle>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mt-2 mb-4">
        {/* Subject selector */}
        <select
          value={selectedSubjectId}
          onChange={(e) => setSelectedSubjectId(e.target.value === "all" ? "all" : Number(e.target.value))}
          className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-400"
        >
          <option value="all">Svi predmeti</option>
          {reports.map((r) => (
            <option key={r.subjectId} value={r.subjectId}>{r.subjectName}</option>
          ))}
        </select>

        {/* Type filter pills */}
        {availableTypes.length > 1 && (
          <div className="flex gap-1 flex-wrap">
            <button
              onClick={() => setSelectedType("all")}
              className={`text-[10px] px-2 py-1 rounded-lg font-medium transition-colors ${selectedType === "all" ? "bg-primary-100 text-primary-700" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
            >
              Sve
            </button>
            {availableTypes.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`text-[10px] px-2 py-1 rounded-lg font-medium transition-colors ${selectedType === t ? "bg-primary-100 text-primary-700" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
              >
                {t}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <SkeletonChart height="h-40" />
      ) : filtered.length === 0 ? (
        <EmptyState message="Nema podataka za ovaj period." />
      ) : (
        <>
          <div className="flex items-end gap-1.5 h-40">
            {filtered.map((s, i) => (
              <div key={i} className="flex flex-col items-center flex-1 gap-1">
                <span className="text-[10px] font-semibold text-gray-500">{Math.round(s.pct)}%</span>
                <div className="relative w-full flex items-end rounded-t-sm overflow-hidden" style={{ height: "90px" }}>
                  <div
                    className="w-full bg-primary-400 hover:bg-primary-500 transition-colors duration-200 cursor-default rounded-t-sm"
                    style={{
                      height: `${(s.pct / maxPct) * 90}px`,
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
            <span>Prikazano: <strong className="text-gray-700">{filtered.length}</strong> termina</span>
            <span>
              Prosek: <strong className="text-gray-700">
                {filtered.length > 0 ? Math.round(filtered.reduce((a, s) => a + s.pct, 0) / filtered.length) : "—"}%
              </strong>
            </span>
          </div>
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// At-Risk Students — per-subject filter + pagination (5 per page)
// ─────────────────────────────────────────────────────────────────────────────

const PAGE_SIZE = 5;

function AtRiskCard({ students, loading, monthlyAvg, subjectOptions }: {
  students: AtRiskStudent[];
  loading: boolean;
  monthlyAvg: number | null;
  subjectOptions: { id: number; name: string }[];
}) {
  const [page, setPage] = useState(0);
  const [filterSubject, setFilterSubject] = useState<number | "all">("all");

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setPage(0); }, [students.length, filterSubject]);

  const filtered = useMemo(() => {
    if (filterSubject === "all") return students;
    return students.filter((s) => s.subjectCode === subjectOptions.find((x) => x.id === filterSubject)?.name || true)
      // filter by matching subject name since AtRiskStudent has subjectName
      .filter((s) => s.subjectName === subjectOptions.find((x) => x.id === filterSubject)?.name);
  }, [students, filterSubject, subjectOptions]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const pageStudents = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="card" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "160ms" }}>
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Trophy size={16} className="text-primary-600" />
          <SectionTitle>Studenti u riziku</SectionTitle>
        </div>
        {!loading && students.length > 0 && (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-600">
            {students.length} studenata
          </span>
        )}
      </div>
      <p className="text-xs text-primary-600 mb-3">
        Ispod praga prisustva — mesecni izvestaj{monthlyAvg !== null && ` · ${monthlyAvg}% prosek`}
      </p>

      {/* Subject filter */}
      {!loading && subjectOptions.length > 1 && (
        <div className="mb-4">
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-primary-400 w-full sm:w-auto"
          >
            <option value="all">Svi predmeti</option>
            {subjectOptions.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[...Array(PAGE_SIZE)].map((_, i) => <Skeleton key={i} className="h-14 w-full rounded-xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center gap-2">
          <CheckCircle size={32} className="text-emerald-400" />
          <p className="text-xs font-semibold text-gray-600">
            {filterSubject !== "all" ? "Nema studenata u riziku za ovaj predmet" : "Nema studenata u riziku"}
          </p>
          <p className="text-[11px] text-gray-400">Svi studenti su u okviru praga prisustva</p>
        </div>
      ) : (
        <>
          <div className="space-y-2">
            {pageStudents.map((s, i) => (
              <div
                key={`${s.studentId}-${s.subjectName}`}
                className="flex items-center justify-between p-3 rounded-xl bg-red-50 border border-red-100"
                style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${i * 50}ms` }}
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-800 truncate">{s.firstName} {s.lastName}</p>
                  <p className="text-[10px] text-gray-500 truncate mt-0.5">
                    {s.subjectName} · {s.attended}/{s.totalSessions} termina
                  </p>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <p className="text-sm font-bold text-red-600">{Math.round(s.attendancePct)}%</p>
                  <p className="text-[10px] text-gray-400">jos {s.remainingAllowed} dozvoljeno</p>
                </div>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <Pagination
              page={page + 1}
              totalPages={totalPages}
              onChange={(p) => setPage(p - 1)}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
            />
          )}
        </>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard
// ─────────────────────────────────────────────────────────────────────────────

export default function AssistantDashboard() {
  const { user } = useAuth();
  const { data: weeklyReport,   isLoading: loadingWeekly   } = useWeeklyReport();
  const { data: monthlyReport,  isLoading: loadingMonthly  } = useMonthlyReport();
  const { data: studentsPage,   isLoading: loadingStudents } = useStudents(1, 200);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();
  const { data: profile } = useAssistantProfile();

  // Live clock
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Derived
  const totalStudents    = studentsPage?.total ?? null;
  const activeSubjCount  = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;
  const weeklyReports    = weeklyReport?.reports  ?? [];
  const monthlyReports   = monthlyReport?.reports ?? [];
  const weeklyTotalSessions = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);

  const weeklyAvg = weeklyReports.length > 0
    ? Math.round(weeklyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / weeklyReports.length)
    : null;

  const monthlyAvg = monthlyReports.length > 0
    ? Math.round(monthlyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / monthlyReports.length)
    : null;

  const uniqueAtRisk: AtRiskStudent[] = monthlyReports
    .flatMap((r) => r.studentsAtRisk.map((s) => ({
      ...s,
      subjectName: r.subjectName,
      subjectCode: r.subjectCode,
      threshold: r.absenceThreshold,
    })))
    .filter((s, i, arr) => arr.findIndex((x) => x.studentId === s.studentId) === i);

  const subjectOptions = monthlyReports.map((r) => ({ id: r.subjectId, name: r.subjectName }));
  const subjectsSorted = [...weeklyReports].sort((a, b) => b.avgAttendancePct - a.avgAttendancePct);
  const totalEnrolled  = weeklyReports.reduce((s, r) => s + r.enrolledCount, 0);

  const dateStr = now.toLocaleDateString("sr-Latn", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const timeShort = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>

        {/* Header */}
        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title={profile ? `Dobrodosli, ${profile.firstName}` : "Pregled sistema"}
          subtitle={dateStr}
          action={
            <div className="flex items-center gap-1.5">
              <Clock size={16} className="text-primary-500" />
              <span className="text-xl sm:text-2xl font-mono font-semibold text-gray-800">
                <span className="hidden sm:inline">{timeStr}</span>
                <span className="sm:hidden">{timeShort}</span>
              </span>
            </div>
          }
        />

        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <DashKpi
            label="Registrovanih studenata"
            value={loadingStudents ? null : String(totalStudents ?? "—")}
            sub={totalEnrolled > 0 ? `${totalEnrolled} upisano aktivno` : undefined}
            color="text-primary-700"
            icon={<Users size={22} />}
            delay={0}
          />
          <DashKpi
            label="Aktivnih predmeta"
            value={loadingSubjects ? null : String(activeSubjCount ?? "—")}
            sub={inactiveSubjCount > 0 ? `${inactiveSubjCount} neaktivnih` : "svi aktivni"}
            color="text-sky-600"
            icon={<Book size={22} />}
            delay={80}
          />
          <DashKpi
            label="Prosecno prisustvo (sed.)"
            value={loadingWeekly ? null : weeklyAvg !== null ? `${weeklyAvg}%` : "—"}
            sub={weeklyTotalSessions > 0 ? `${weeklyTotalSessions} termina` : undefined}
            color={weeklyAvg !== null ? weeklyAvg >= 80 ? "text-emerald-600" : weeklyAvg >= 65 ? "text-amber-600" : "text-red-500" : "text-gray-400"}
            icon={<Activity size={22} />}
            delay={160}
          />
          <DashKpi
            label="Studenti u riziku"
            value={loadingMonthly ? null : String(uniqueAtRisk.length)}
            sub={monthlyAvg !== null ? `${monthlyAvg}% mesecni prosek` : undefined}
            color={uniqueAtRisk.length === 0 ? "text-emerald-600" : uniqueAtRisk.length <= 3 ? "text-amber-600" : "text-red-500"}
            icon={<Alert size={22} />}
            delay={240}
          />
        </div>

        {/* Chart + Top subjects */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <AttendanceChart reports={weeklyReports} loading={loadingWeekly} />

          {/* Top subjects */}
          <div className="card lg:col-span-3" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "120ms" }}>
            <SectionTitle>Predmeti po prisustvu</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">Sedmicni izvestaj — rangirano od najboljeg prisustva</p>

            {loadingWeekly ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-9 w-full rounded-lg" />)}
              </div>
            ) : subjectsSorted.length === 0 ? (
              <EmptyState message="Nema izvestaja za ovaj period." />
            ) : (
              <div className="space-y-3">
                {subjectsSorted.slice(0, 6).map((s, i) => (
                  <div key={s.subjectId} className="flex items-center gap-3"
                    style={{ animation: "var(--animate-fade-in)", animationDelay: `${150 + i * 40}ms` }}>
                    <span className="text-xs font-bold text-gray-300 w-4 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs font-medium text-gray-800 truncate">{s.subjectName}</span>
                        <span className="text-xs font-bold text-gray-700 ml-2 shrink-0">{Math.round(s.avgAttendancePct)}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${s.avgAttendancePct >= 85 ? "bg-emerald-400" : s.avgAttendancePct >= 70 ? "bg-amber-400" : "bg-red-400"}`}
                          style={{ width: `${s.avgAttendancePct}%`, animation: "var(--animate-progress-fill)", animationDelay: `${200 + i * 50}ms` }}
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

        {/* At-risk + System status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AtRiskCard
            students={uniqueAtRisk}
            loading={loadingMonthly}
            monthlyAvg={monthlyAvg}
            subjectOptions={subjectOptions}
          />
          <SystemStatusCard />
        </div>

        {/* Monthly overview + Maintenance */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Monthly cards — 2/3 width */}
          <div className="card lg:col-span-2" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "260ms" }}>
            <SectionTitle>Mesecni pregled predmeta</SectionTitle>
            <p className="text-xs text-primary-600 mb-4">Statistike prisustva po predmetima za tekuci mesec</p>

            {loadingMonthly ? (
              <div className="grid grid-cols-2 gap-3">
                {[...Array(4)].map((_, i) => <SkeletonKpiCard key={i} delay={i * 60} />)}
              </div>
            ) : monthlyReports.length === 0 ? (
              <EmptyState message="Nema mesecnih podataka." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {monthlyReports.map((r, i) => {
                  const p = Math.round(r.avgAttendancePct);
                  const riskCount = r.studentsAtRisk.length;
                  return (
                    <div
                      key={r.subjectId}
                      className="p-3 rounded-xl border border-gray-100 bg-gray-50 hover:border-primary-200 hover:bg-primary-50/30 transition-all duration-150"
                      style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${i * 40}ms` }}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-800 truncate">{r.subjectName}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5 font-mono">{r.subjectCode}</p>
                        </div>
                        <span className={`text-xs font-bold shrink-0 ${p >= 85 ? "text-emerald-600" : p >= 70 ? "text-amber-600" : "text-red-500"}`}>{p}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden mb-2">
                        <div className={`h-full rounded-full ${p >= 85 ? "bg-emerald-400" : p >= 70 ? "bg-amber-400" : "bg-red-400"}`} style={{ width: `${p}%` }} />
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-400">
                        <span>{r.enrolledCount} studenata</span>
                        <span>{r.totalSessions} termina</span>
                        {riskCount > 0 && <span className="text-red-500 font-medium">{riskCount} u riziku</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Maintenance mode — 1/3 width */}
          {user && <MaintenancePanel userId={user.sub ?? 0} />}
        </div>

      </div>
    </Layout>
  );
}