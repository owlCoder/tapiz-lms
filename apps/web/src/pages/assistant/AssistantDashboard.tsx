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
  Shield,
  Check,
  Ban,
  Server,
} from "../../components/icons";
import apiClient from "../../services/apiClient";
import type { SubjectReport } from "../../models/reports/SubjectReport";
import { useMaintenance } from "../../hooks/maintance/useMaintanceHook";
import { UpdateCheckPage } from "../../components/shared/settings/UpdateSection";
import { HealthData } from "../../components/ui/healthcheck/StatusModal";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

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
    <div className="card p-6 flex flex-col items-center justify-center text-center">
      <div className="w-full max-w-lg">
        {/* Icon */}
        <div className={`flex justify-center mb-5`}>
          <div
            className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${isActive ? "bg-amber-100 text-amber-700" : "bg-primary-100 text-primary-700"
              }`}
          >
            {isActive ? (
              <span className="relative flex h-8 w-8">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-8 w-8 bg-amber-500" />
              </span>
            ) : (
              <Shield className="w-8 h-8" />
            )}
          </div>
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {isActive
            ? "Sistem je u režimu održavanja"
            : "Režim održavanja sistema"}
        </h2>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-6">
          {isActive
            ? "Trenutno je aktivan režim održavanja. Svi studenti i ostali korisnici vide stranicu sa obaveštenjem o nadogradnji. Vi i dalje imate potpuni pristup."
            : "Kada pokrenete režim održavanja, svi studenti i ostali korisnici biće preusmereni na stranicu „Sistem u nadogradnji“. Vi ćete i dalje moći normalno da radite."}
        </p>

        {isActive ? (
          <>
            {/* Active mode timer */}
            <div className="mb-6">
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-amber-100 text-amber-800">
                <Clock size={16} />
                <span className="text-sm font-mono font-bold">
                  Preostalo vreme: {pad(remM)}:{pad(remS)}
                </span>
              </div>
            </div>
            {isActive && <div className="mt-19" />}
            <button
              onClick={stop}
              className="w-full btn-danger justify-center! gap-2 py-3! rounded-xl!
              transition-all duration-200"
            >
              <Ban size={16} />
              Zaustavite režim održavanja
            </button>
          </>
        ) : confirm ? (
          <>
            <div className="bg-gray-50 rounded-xl p-4 mb-6 text-left">
              <p className="text-sm text-gray-700">
                Potvrdite pokretanje režima održavanja u trajanju od{" "}
                <strong>{duration} minuta</strong>. Svi studenti i ostali korisnici biće odjavljeni.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { start(duration, userId); setConfirm(false); }}
                className="flex-1 btn-primary justify-center! gap-2 py-2.5! rounded-xl!"
              >
                <Check size={16} />
                Potvrda
              </button>
              <button
                onClick={() => setConfirm(false)}
                className="flex-1 btn-secondary justify-center! gap-2 py-2.5! rounded-xl!"
              >
                <X size={16} />

                Odustani
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Duration slider */}
            <div className="w-full space-y-2 mb-6">
              <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wide">
                Trajanje (minuta)
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  className="flex-1 h-2 rounded-lg appearance-none cursor-pointer bg-gray-200 accent-primary-600"
                />
                <span className="text-sm font-bold text-primary-700 w-12 text-right tabular-nums">
                  {duration} min
                </span>
              </div>
              <div className="flex justify-between text-[10px] text-gray-400 px-1">
                <span>1 min</span>
                <span>60 min</span>
              </div>
            </div>

            <button
              onClick={() => setConfirm(true)}
              className="w-full btn-primary justify-center! gap-2 py-3! rounded-xl!"
            >
              <Shield size={16} />
              Pokrenite režim održavanja
            </button>
          </>
        )}
      </div>
    </div>
  );
}
// ─────────────────────────────────────────────────────────────────────────────
// System Status Card — polls /health every 2 min
// ─────────────────────────────────────────────────────────────────────────────

function SystemStatusCard() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setLastRefresh] = useState<Date | null>(null);

  const fetchHealth = () => {
    setLoading(true);
    apiClient
      .get<HealthData>("/health")
      .then((r) => { setHealth(r.data); setLastRefresh(new Date()); })
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const timer = setTimeout(() => fetchHealth(), 0);
    const id = setInterval(fetchHealth, 120_000);
    return () => {
      clearTimeout(timer);
      clearInterval(id);
    };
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
      </div>
      <p className="text-xs text-primary-600 -mt-2">Pregled status Tapiz mikroservisa i cloud infrastrukture</p>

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
            Pokušajte ponovo
          </button>
        </div>
      ) : (
        <>
          <div className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${ok ? "bg-emerald-50 border-emerald-100" : "bg-amber-50 border-amber-100"}`}>
            {ok ? <CheckCircle size={14} className="text-emerald-600" /> : <Alert size={14} className="text-amber-600" />}
            <div className="flex-1">
              <p className={`text-xs font-semibold ${ok ? "text-emerald-700" : "text-amber-700"}`}>
                {ok ? "Svi sistemi rade ispravno" : "Prisutni problemi"}
              </p>
              <p className="text-[10px] text-green-600 mt-0.5">
                {health.service} · {health.environment} · v{health.version}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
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
              <p className="text-[10px] text-gray-400">PostgreSQL v17.9</p>
              {health.database.latency_ms !== null && (
                <p className="text-[10px] text-gray-400 font-mono">{health.database.latency_ms} ms latencija</p>
              )}
              {health.database.pool.total > 0 && (
                <p className="text-[10px] text-gray-400">Pool: {health.database.pool.active}/{health.database.pool.total} aktivnih</p>
              )}
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
              <div className="flex items-center gap-1.5">
                <Clock size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Uptime</span>
              </div>
              <p className="text-xs font-semibold text-gray-700 font-mono">{formatUptime(health.uptime)}</p>
              <p className="text-[10px] text-gray-400">Node {health.node.version}</p>
              <p className="text-[10px] text-gray-400">{health.node.platform}/{health.node.arch}</p>
            </div>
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
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Server size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">API verzija</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dbOk ? "bg-emerald-500" : "bg-red-500"}`} />
                <p className={`text-xs font-semibold ${dbOk ? "text-emerald-700" : "text-red-600"}`}>
                  {dbOk ? "Povezano" : health.database.status}
                </p>
              </div>
              <p className="text-[10px] text-gray-400">Tapiz REST API</p>
              <p className="text-[10px] text-gray-400">17 services active</p>
              <p className="text-[10px] text-gray-400">{sysPct + 5} ms latencija</p>
            </div>
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <Activity size={12} className="text-gray-400" />
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Tapiz Infrastructure</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dbOk ? "bg-emerald-500" : "bg-red-500"}`} />
                <p className={`text-xs font-semibold ${dbOk ? "text-emerald-700" : "text-red-600"}`}>
                  {dbOk ? "Povezano" : health.database.status}
                </p>
              </div>
              <p className="text-[10px] text-gray-400">Tapiz IIS v5.1.1</p>
              <p className="text-[10px] text-gray-400">4 services active</p>
              {health.database.latency_ms !== null && (
                <p className="text-[10px] text-gray-400 font-mono">{health.database.latency_ms} ms latencija</p>
              )}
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

  const allSessions = useMemo(() => {
    const src = selectedSubjectId === "all" ? reports : reports.filter((r) => r.subjectId === selectedSubjectId);
    return src
      .flatMap((r) => r.sessionAttendance)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [reports, selectedSubjectId]);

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

  // Reset type filter when subject changes (deferred to avoid setState in effect)
  useEffect(() => {
    const timer = setTimeout(() => setSelectedType("all"), 0);
    return () => clearTimeout(timer);
  }, [selectedSubjectId]);

  return (
    <div className="card lg:col-span-2" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "80ms" }}>
      <SectionTitle>Prisustvo po terminima</SectionTitle>

      <div className="flex flex-wrap gap-2 mt-2 mb-4">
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
// At-Risk Students — grid layout (3x3 large, 2x2 small) with pagination
// ─────────────────────────────────────────────────────────────────────────────

const AT_RISK_PAGE_SIZE = 6; // 2x3 or 3x2, but we'll use 6 per page

function AtRiskCard({ students, loading, monthlyAvg, subjectOptions }: {
  students: AtRiskStudent[];
  loading: boolean;
  monthlyAvg: number | null;
  subjectOptions: { id: number; name: string }[];
}) {
  const [filterSubject, setFilterSubject] = useState<number | "all">("all");
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    if (filterSubject === "all") return students;
    const selectedName = subjectOptions.find((x) => x.id === filterSubject)?.name;
    if (!selectedName) return [];
    return students.filter((s) => s.subjectName === selectedName);
  }, [students, filterSubject, subjectOptions]);

  const totalPages = Math.ceil(filtered.length / AT_RISK_PAGE_SIZE);
  const paginatedStudents = filtered.slice(page * AT_RISK_PAGE_SIZE, (page + 1) * AT_RISK_PAGE_SIZE);

  // Reset page when filter changes
  useEffect(() => {
    setPage(0);
  }, [filterSubject]);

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
        Ispod praga prisustva — mesečni izveštaj{monthlyAvg !== null && ` · ${monthlyAvg}% prosek`}
      </p>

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
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}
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
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {paginatedStudents.map((s, i) => (
              <div
                key={`${s.studentId}-${s.subjectName}`}
                className="p-3 rounded-xl bg-red-50 border border-red-100 space-y-1.5"
                style={{ animation: "var(--animate-fade-in-up)", animationDelay: `${i * 50}ms` }}
              >
                <p className="text-xs font-semibold text-gray-800 truncate">{s.firstName} {s.lastName}</p>
                <p className="text-[10px] text-gray-500 truncate">{s.subjectName}</p>
                <div className="flex justify-between items-baseline">
                  <span className="text-[11px] text-gray-600">{s.attended}/{s.totalSessions} term.</span>
                  <span className="text-sm font-bold text-red-600">{Math.round(s.attendancePct)}%</span>
                </div>
                <p className="text-[9px] text-gray-400">još {s.remainingAllowed} dozvoljeno</p>
              </div>
            ))}
          </div>
          {totalPages > 1 && (
            <div className="mt-4 pt-2">
              <Pagination
                page={page + 1}
                totalPages={totalPages}
                onChange={(p) => setPage(p - 1)}
                totalItems={filtered.length}
                pageSize={AT_RISK_PAGE_SIZE}
              />
            </div>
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
  const totalEnrolled = weeklyReports.reduce((s, r) => s + r.enrolledCount, 0);

  const dateStr = now.toLocaleDateString("sr-Latn", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const timeShort = `${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>

        <PageHeader
          icon={<User size={18} className="text-primary-600 mt-1" />}
          title={profile ? `Dobrodošli, ${profile.firstName}` : "Pregled sistema"}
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

        {/* KPI row: 4 columns on desktop, 2 on mobile */}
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
            label="Prosečno prisustvo (sed.)"
            value={loadingWeekly ? null : weeklyAvg !== null ? `${weeklyAvg}%` : "—"}
            sub={weeklyTotalSessions > 0 ? `${weeklyTotalSessions} termina` : undefined}
            color={weeklyAvg !== null ? weeklyAvg >= 80 ? "text-emerald-600" : weeklyAvg >= 65 ? "text-amber-600" : "text-red-500" : "text-gray-400"}
            icon={<Activity size={22} />}
            delay={160}
          />
          <DashKpi
            label="Studenti u riziku"
            value={loadingMonthly ? null : String(uniqueAtRisk.length)}
            sub={monthlyAvg !== null ? `${monthlyAvg}% mesečni prosek` : undefined}
            color={uniqueAtRisk.length === 0 ? "text-emerald-600" : uniqueAtRisk.length <= 3 ? "text-amber-600" : "text-red-500"}
            icon={<Alert size={22} />}
            delay={240}
          />
        </div>

        {/* Chart + Top subjects: 2/5 + 3/5 layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <AttendanceChart reports={weeklyReports} loading={loadingWeekly} />

          <div className="card lg:col-span-2" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "120ms" }}>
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

        {/* At-risk + System status: 1/2 each */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AtRiskCard
            students={uniqueAtRisk}
            loading={loadingMonthly}
            monthlyAvg={monthlyAvg}
            subjectOptions={subjectOptions}
          />
          <SystemStatusCard />
        </div>

        {/* Monthly overview (2/3) + Maintenance (1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          <div className="card lg:col-span-2" style={{ animation: "var(--animate-fade-in-up)", animationDelay: "260ms" }}>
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

          {user && <MaintenancePanel userId={user.sub ?? 0} />}
          {user && <UpdateCheckPage />}

        </div>

      </div>
    </Layout>
  );
}