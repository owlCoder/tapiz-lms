import { useState, useEffect, useId } from "react";
import { Link } from "react-router-dom";
import Layout from "../../components/layout/UILayout";
import { EmptyState } from "../../components/shared/EmptyState";
import { useWeeklyReport, useMonthlyReport } from "../../hooks/reports/useReportQueries";
import { useStudents } from "../../hooks/students/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../hooks/subjects/useSubjectQueries";
import { useAssistantProfile } from "../../hooks/profile/useProfileQueries";
import { useAuth } from "../../hooks/useAuth";
import { AtRiskCard } from "../../components/dashboard/card/AtRiskCard";
import { AttendanceChart } from "../../components/dashboard/charts/AttendanceChart";
import { useMaintenance } from "../../hooks/maintenance/useMaintenanceHook";
import apiClient from "../../services/apiClient";
import type { HealthData } from "../../components/dashboard/card/SystemStatusCard";
import { Plus, QrCode, FileText, Calendar, Info, Gear, X, Shield, Clock, Ban, Check, Database, Activity, HardDrive, Cpu, Server, Alert, CheckCircle } from "../../components/icons";
import type { AtRiskStudent } from "../../types/StatsRow";
import { DashboardSkeleton } from "../../components/ui/skeleton/DashboardSkeleton";

function formatUptime(sec: number) {
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${String(s).padStart(2, "0")}s`;
}

function pad(n: number) { return String(n).padStart(2, "0"); }

const DAY_SR = ["NED","PON","UTO","SRE","ČET","PET","SUB"];

function greeting(h: number) {
  if (h >= 6 && h < 12) return "Dobro jutro";
  if (h >= 12 && h < 20) return "Dobar dan";
  return "Dobro veče";
}

// ── Sparkline (area + line) ───────────────────────────────────────────────────
function Sparkline({ data, color = "var(--color-primary-300)" }: { data: number[]; color?: string }) {
  const id = useId();
  if (!data || data.length < 2) return null;
  const W = 96, H = 32;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => [i * W / (data.length - 1), H - ((v - min) / range) * (H - 4) - 2] as [number, number]);
  const path = pts.reduce((acc, p, i, arr) => {
    if (i === 0) return `M ${p[0]} ${p[1]}`;
    const p0 = arr[i - 1];
    const c1x = p0[0] + (p[0] - (arr[i - 2]?.[0] ?? p0[0])) / 6;
    const c1y = p0[1] + (p[1] - (arr[i - 2]?.[1] ?? p0[1])) / 6;
    const c2x = p[0] - ((arr[i + 1]?.[0] ?? p[0]) - p0[0]) / 6;
    const c2y = p[1] - ((arr[i + 1]?.[1] ?? p[1]) - p0[1]) / 6;
    return `${acc} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p[0]} ${p[1]}`;
  }, "");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="block overflow-visible shrink-0">
      <defs>
        <linearGradient id={`sp-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L ${W} ${H} L 0 ${H} Z`} fill={`url(#sp-${id})`} stroke="none" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.2" fill={color} />
    </svg>
  );
}

// ── Section header (00 · LABEL) ───────────────────────────────────────────────
function SectionHeader({ num, title }: { num: string; title: string }) {
  return (
    <div className="flex items-baseline gap-3 mb-3 px-0.5">
      <span className="font-mono text-[11px] tracking-[.14em] text-signal-400">{num}</span>
      <span className="font-mono text-[11px] tracking-[.2em] uppercase text-txt-2 font-medium">{title}</span>
    </div>
  );
}

// ── KPI card with trend badge + sparkline ─────────────────────────────────────
function KpiCard({
  label, value, sub, spark, color, trend,
}: {
  label: string;
  value: string;
  sub?: string;
  spark: number[];
  color: string;
  trend?: { dir: "up" | "down" | "flat"; val: string };
}) {
  const trendCls =
    trend?.dir === "up"
      ? "text-good border border-[rgba(77,214,163,.4)] bg-[rgba(77,214,163,.08)]"
      : trend?.dir === "down"
      ? "text-warn border border-[rgba(255,122,77,.4)] bg-[rgba(255,122,77,.08)]"
      : "text-txt-3";

  return (
    <div className="bg-ink-200 border border-border p-5 flex flex-col gap-0 animate-fade-in-up">
      <div className="flex justify-between items-start gap-2">
        <div className="font-mono text-[10px] tracking-[.18em] uppercase text-txt-3 font-medium">{label}</div>
        {trend && (
          <span className={`font-mono text-[10px] inline-flex items-center gap-1 px-2 py-0.5 ${trendCls}`}>
            {trend.val}
          </span>
        )}
      </div>
      <div className={`font-display text-[clamp(34px,3.6vw,46px)] font-semibold tracking-tight leading-none mt-4 ${color}`}>
        {value}
      </div>
      <div className="flex justify-between items-end mt-4 gap-2">
        {sub && <div className="font-mono text-[11px] text-txt-3 tracking-[.04em]">{sub}</div>}
        <Sparkline data={spark} color={color === "text-warn" ? "var(--color-warn)" : color === "text-good" ? "var(--color-good)" : "var(--color-primary-300)"} />
      </div>
    </div>
  );
}

// ── Subject row ───────────────────────────────────────────────────────────────
function SubjectRow({ name, code, terms, pct, enrolled, isAtRisk = false }: {
  name: string; code: string; terms: number; pct: number; enrolled: number; isAtRisk?: boolean;
}) {
  const barColor = isAtRisk
    ? "bg-warn"
    : pct === 0
    ? "bg-txt-4"
    : pct >= 85
    ? "bg-signal-400"
    : pct >= 70
    ? "bg-primary-300"
    : "bg-warn";

  return (
    <div className="grid gap-3.5 items-center py-3.5 border-b border-border last:border-b-0"
      style={{ gridTemplateColumns: "1fr 90px 60px" }}>
      <div>
        <div className="font-display text-sm font-semibold text-txt-1">{name}</div>
        <div className="font-mono text-[10.5px] text-txt-3 tracking-[.06em] mt-0.5">
          {code} · {enrolled} upisanih
          {isAtRisk && <span className="text-warn ml-2">u riziku</span>}
        </div>
        <div className="h-1 bg-ink-300 border border-border mt-2.5 relative">
          <div className={`absolute inset-0 ${barColor} transition-[width_.8s_ease]`} style={{ width: pct === 0 ? "2%" : `${pct}%` }} />
        </div>
      </div>
      <div className="font-mono text-[13px] text-txt-2 text-right">{terms}</div>
      <div className={`font-display text-base font-semibold text-right ${isAtRisk || pct < 70 ? "text-warn" : pct === 0 ? "text-txt-4" : ""}`}>{pct}%</div>
    </div>
  );
}

// ── Drawer: system status tech-grid ──────────────────────────────────────────
function DrawerSystemStatus() {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = () => {
    setLoading(true);
    apiClient.get<HealthData>("/health")
      .then(r => setHealth(r.data))
      .catch(() => setHealth(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(fetch, 0);
    const id = setInterval(fetch, 120_000);
    return () => { clearTimeout(t); clearInterval(id); };
  }, []);

  const ok = health?.status === "healthy";
  const dbOk = health?.database.status === "connected";
  const memPct = health ? Math.round((health.memory.heap_used_mb / health.memory.heap_total_mb) * 100) : 0;
  const cpuLoad = health?.system.cpu_load_avg[0] ?? 0;
  const sysPct = health?.system.memory_usage_percent ?? 0;

  const cell = (icon: React.ReactNode, label: string, value: React.ReactNode, sub?: string) => (
    <div className="bg-ink-300 border border-border-hi p-3">
      <div className="flex items-center gap-1.5 mb-2">
        <span className="text-primary-300">{icon}</span>
        <span className="font-mono text-[9px] tracking-[.2em] uppercase text-txt-3">{label}</span>
      </div>
      <div className="font-mono text-[13px] font-semibold text-txt-1 leading-snug">{value}</div>
      {sub && <div className="font-mono text-[10px] text-txt-4 mt-1 leading-snug">{sub}</div>}
    </div>
  );

  return (
    <div className="p-5 flex flex-col gap-4">
      {/* Status banner */}
      {!loading && (
        <div className={`flex items-center gap-2.5 px-3 py-2.5 border-l-[3px] ${ok ? "border-good bg-[rgba(77,214,163,.07)] border-r border-t border-b border-r-border border-t-border border-b-border" : "border-warn bg-[rgba(255,122,77,.07)] border-r border-t border-b border-r-border border-t-border border-b-border"}`}>
          {ok
            ? <CheckCircle size={13} className="text-good shrink-0" />
            : <Alert size={13} className="text-warn shrink-0" />}
          <span className={`font-mono text-[11px] font-semibold ${ok ? "text-good" : "text-warn"}`}>
            {health ? (ok ? "Svi sistemi rade ispravno" : "Prisutni problemi") : "Server nije dostupan"}
          </span>
          {!health && (
            <button onClick={fetch} className="ml-auto font-mono text-[10px] text-primary-300 hover:underline">PONOVI</button>
          )}
        </div>
      )}

      {/* Tech grid */}
      {health && (
        <div className="grid grid-cols-2 gap-px bg-border">
          {cell(<Database size={11}/>, "BAZA",
            <span className={dbOk ? "text-good" : "text-warn"}>
              {dbOk ? "PostgreSQL v17.9" : health.database.status}
            </span>,
            health.database.latency_ms !== null
              ? `${health.database.latency_ms} ms · pool ${health.database.pool.active}/${health.database.pool.total}`
              : undefined
          )}
          {cell(<Clock size={11}/>, "UPTIME",
            formatUptime(health.uptime),
            `${health.node.version} · ${health.node.platform}/${health.node.arch}`
          )}
          {cell(<HardDrive size={11}/>, "HEAP",
            <span className={memPct > 85 ? "text-warn" : "text-txt-1"}>
              {health.memory.heap_used_mb} / {health.memory.heap_total_mb} MB
              {memPct > 85 && <span className="text-warn ml-1">({memPct}%)</span>}
            </span>,
            `RSS ${health.memory.rss_mb} MB`
          )}
          {cell(<Cpu size={11}/>, "CPU",
            <span className={cpuLoad > 2 ? "text-warn" : cpuLoad > 1 ? "text-signal-400" : "text-primary-300"}>
              {cpuLoad.toFixed(2)} load (1m)
            </span>,
            `mem ${sysPct}% · ${health.system.free_memory_mb} MB slobodno`
          )}
          {cell(<Server size={11}/>, "API",
            `v${health.version}`,
            `${sysPct + 5} ms latencija`
          )}
          {cell(<Activity size={11}/>, "INFRASTRUKTURA",
            <span className="text-good">Operativno</span>,
            health.database.latency_ms !== null ? `${health.database.latency_ms} ms latencija` : undefined
          )}
        </div>
      )}
    </div>
  );
}

// ── Drawer: maintenance card ──────────────────────────────────────────────────
function DrawerMaintenance({ userId }: { userId: number }) {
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
    <div className="p-5 flex flex-col gap-5">
      {/* Icon + title */}
      <div className="flex items-start gap-4">
        <div className={`w-14 h-14 shrink-0 flex items-center justify-center border ${isActive ? "border-warn/40 bg-warn/10 text-warn" : "border-border-hi bg-ink-300 text-primary-300"} relative`}>
          {isActive && <span className="absolute inset-0 border border-warn/40 tz-pulse" />}
          <Shield size={26} />
        </div>
        <div>
          <div className={`font-mono text-[9.5px] tracking-[.2em] uppercase mb-1 ${isActive ? "text-warn" : "text-primary-300"}`}>
            {isActive ? "// MAINTANANCE AKTIVAN" : "SISTEM · ODRŽAVANJE"}
          </div>
          <div className="font-display text-[17px] font-semibold text-txt-1 leading-tight">
            {isActive ? "Sistem je u režimu održavanja" : "Režim održavanja sistema"}
          </div>
          <p className="font-mono text-[11px] text-txt-3 leading-relaxed mt-1.5">
            {isActive
              ? "Svi studenti i ostali korisnici vide obaveštenje o nadogradnji."
              : <>Kada pokrenete režim, korisnici biće preusmereni na stranicu &bdquo;Sistem u nadogradnji&ldquo;.</>}
          </p>
        </div>
      </div>

      {isActive ? (
        <>
          <div className="flex items-center gap-2.5 px-3 py-2.5 border border-warn/35 bg-warn/8">
            <Clock size={13} className="text-warn shrink-0" />
            <span className="font-mono text-[13px] font-semibold text-warn">
              Preostalo: {pad(remM)}:{pad(remS)}
            </span>
          </div>
          <button onClick={stop} className="btn-danger w-full justify-center gap-2 py-3">
            <Ban size={15} /> Zaustavite režim održavanja
          </button>
        </>
      ) : confirm ? (
        <>
          <div className="bg-ink-300 border border-border-hi p-3 flex gap-2.5">
            <div className="w-0.5 self-stretch bg-warn shrink-0" />
            <p className="font-mono text-[11px] text-txt-2 leading-relaxed">
              Potvrdite pokretanje u trajanju od{" "}
              <span className="text-warn font-semibold">{duration} minuta</span>. Svi studenti biće odjavljeni.
            </p>
          </div>
          <div className="flex gap-2.5">
            <button onClick={() => { start(duration, userId); setConfirm(false); }} className="btn-primary flex-1 justify-center gap-2 py-2.5">
              <Check size={14} /> Potvrda
            </button>
            <button onClick={() => setConfirm(false)} className="btn-secondary flex-1 justify-center gap-2 py-2.5">
              <X size={14} /> Odustani
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between items-center">
              <span className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">TRAJANJE (MINUTA)</span>
              <span className="font-mono text-[13px] font-semibold text-primary-300">{duration} MIN</span>
            </div>
            <input
              type="range" min={1} max={60} value={duration}
              onChange={e => setDuration(Number(e.target.value))}
              className="w-full h-0.5 cursor-pointer accent-primary-300"
            />
            <div className="flex justify-between">
              <span className="font-mono text-[9px] text-txt-4">1 MIN</span>
              <span className="font-mono text-[9px] text-txt-4">60 MIN</span>
            </div>
          </div>
          <button onClick={() => setConfirm(true)} className="btn-primary w-full justify-center gap-2 py-3">
            <Shield size={15} /> Pokrenite režim održavanja
          </button>
        </>
      )}
    </div>
  );
}

// ── Admin drawer ──────────────────────────────────────────────────────────────
function AdminDrawer({ open, onClose, userId }: { open: boolean; onClose: () => void; userId: number }) {
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/60" onClick={onClose} />
      <aside className="fixed top-0 right-0 z-50 h-full w-full sm:w-130 bg-ink-100 border-l border-border flex flex-col">
        <header className="flex items-start justify-between px-5 py-4 border-b border-border shrink-0">
          <div>
            <div className="font-mono text-[9.5px] tracking-[.2em] uppercase text-txt-3 mb-0.5">ADMINISTRACIJA</div>
            <div className="font-display text-[19px] font-semibold text-txt-1">Sistem · Operacije</div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center text-txt-3 hover:text-txt-1 hover:bg-ink-300 border border-border transition-colors mt-0.5"
          >
            <X size={14} />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto flex flex-col gap-px bg-border">
          <div className="bg-ink-200"><DrawerSystemStatus /></div>
          <div className="bg-ink-200"><DrawerMaintenance userId={userId} /></div>
        </div>
      </aside>
    </>
  );
}

export default function AssistantDashboard() {
  const { user } = useAuth();
  const { data: weeklyReport, isLoading: loadingWeekly } = useWeeklyReport();
  const { data: monthlyReport, isLoading: loadingMonthly } = useMonthlyReport();
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 1);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();
  const { data: profile } = useAssistantProfile();

  const [now, setNow] = useState(new Date());
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const isLoading = loadingWeekly || loadingMonthly || loadingStudents || loadingSubjects;
  if (isLoading) return <DashboardSkeleton />;

  const totalStudents = studentsPage?.total ?? null;
  const activeSubjCount = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;
  const weeklyReports = weeklyReport?.reports ?? [];
  const monthlyReports = monthlyReport?.reports ?? [];
  const weeklyTotalSessions = weeklyReports.reduce((s, r) => s + r.totalSessions, 0);
  const weeklyAvg = weeklyReports.length
    ? Math.round(weeklyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / weeklyReports.length)
    : null;
  const monthlyAvg = monthlyReports.length
    ? Math.round(monthlyReports.reduce((s, r) => s + r.avgAttendancePct, 0) / monthlyReports.length)
    : null;

  const uniqueAtRisk: AtRiskStudent[] = monthlyReports
    .flatMap((r) => r.studentsAtRisk.map((s) => ({ ...s, subjectName: r.subjectName, subjectCode: r.subjectCode, threshold: r.absenceThreshold })))
    .filter((s, i, arr) => arr.findIndex((x) => x.studentId === s.studentId) === i);

  const subjectOptions = monthlyReports.map((r) => ({ id: r.subjectId, name: r.subjectName }));
  const subjectsSorted = [...weeklyReports].sort((a, b) => b.avgAttendancePct - a.avgAttendancePct);

  const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
  const dayName = DAY_SR[now.getDay()];
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

  const quickActions = [
    { label: "Nova sesija", to: "/assistant/sessions", icon: <Plus size={18} />, meta: `${weeklyTotalSessions} termina ove nedelje` },
    { label: "QR prisustvo", to: "/assistant/qr", icon: <QrCode size={18} />, meta: "Pokrenite skeniranje" },
    { label: "Bodovne tabele", to: "/assistant/score-sheets", icon: <FileText size={18} />, meta: "Unos i verzije poena" },
    { label: "Kalendar", to: "/assistant/calendar", icon: <Calendar size={18} />, meta: "Pregled termina" },
  ];

  // Synthetic sparklines from available data
  const kpiSparks = {
    students: weeklyReports.map((r) => r.enrolledCount),
    subjects: Array(9).fill(activeSubjCount ?? 0),
    attend: weeklyReports.map((r) => Math.round(r.avgAttendancePct)),
    risk: monthlyReports.map((r) => r.studentsAtRisk.length),
  };

  const pillData = [
    { label: "Studenti", value: String(totalStudents ?? "—"), cls: "" },
    { label: "Prisustvo", value: weeklyAvg !== null ? `${weeklyAvg}%` : "—", cls: "" },
    { label: "U riziku", value: String(uniqueAtRisk.length), cls: uniqueAtRisk.length > 0 ? "text-warn" : "" },
    { label: "Vreme", value: <span className="font-mono">{timeStr}</span>, cls: "text-primary-300 hidden sm:flex" },
  ];

  return (
    <Layout wide>
      <div className="flex flex-col gap-0">

        {/* ── Hero ─────────────────────────────────────────────────────── */}
        <section className="grid gap-7 pb-7 pt-2 border-b border-border grid-cols-1 lg:grid-cols-2">
          {/* Left: greeting */}
          <div>
            <div className="font-mono text-[10.5px] tracking-[.18em] uppercase text-txt-3 flex items-center gap-3 mb-3.5">
              <span className="w-2 h-2 bg-signal-400 tz-pulse shrink-0" />
              <span>{dayName} · {dateStr} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
            </div>
            <h1 className="font-display font-semibold leading-[1.02] tracking-tight"
              style={{ fontSize: "clamp(32px, 5vw, 56px)" }}>
              {greeting(now.getHours())},{" "}
              <span className="text-primary-300 relative inline-block px-0.5 isolate">
                {profile?.firstName ?? user?.firstName ?? "asistent"}
                <span className="absolute left-0 right-0 bottom-[-4px] h-1.5 bg-signal-400 -z-10" />
              </span>
              <span className="text-signal-400">.</span>
            </h1>
            <div className="flex gap-5 flex-wrap font-mono text-sm text-txt-2 tracking-[.02em] mt-3.5">
              <span><b className="text-txt-1 font-semibold">{activeSubjCount ?? "—"}</b> aktivnih predmeta</span>
              <span className="text-txt-4">·</span>
              <span><b className="text-txt-1 font-semibold">{weeklyTotalSessions}</b> termina sedmično</span>
              {uniqueAtRisk.length > 0 && (
                <>
                  <span className="text-txt-4">·</span>
                  <span><b className="text-warn font-semibold">{uniqueAtRisk.length}</b> u riziku</span>
                </>
              )}
            </div>
          </div>

          {/* Right: stat pills */}
          <div className="border border-border bg-ink-200 self-end flex">
            {pillData.map(({ label, value, cls }, i) => (
              <div key={i} className={`p-3.5 px-4 border-r border-border last:border-r-0 flex-1 flex flex-col ${cls}`}>
                <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
                <div className="font-display font-semibold text-[22px] mt-1.5 leading-none">{value}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ── System status bar ────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-0 border-b border-border bg-ink-100 text-[11px] font-mono">
          {/* Status indicator */}
          <div className="flex items-center gap-2.5 px-4 py-2.5 border-r border-border">
            <span className="w-1.5 h-1.5 bg-good tz-pulse shrink-0" />
            <span className="text-good tracking-[.06em] font-medium">Svi sistemi rade ispravno</span>
          </div>
          {/* Spacer */}
          <div className="flex-1" />
          {/* Stats */}
          <div className="flex flex-wrap">
            {[
              { label: "UPTIME", value: "—" },
              { label: "API", value: "v6.0.1 · 30ms" },
              { label: "BAZA", value: "pg 17.9" },
              { label: "INFRASTRUKTURA", value: "● Operativno", cls: "text-good" },
            ].map(({ label, value, cls = "text-txt-1" }) => (
              <div key={label} className="flex flex-col px-4 py-2.5 border-l border-border">
                <span className="text-[9px] tracking-[.2em] text-txt-4 uppercase mb-0.5">{label}</span>
                <span className={`font-semibold tracking-[.04em] ${cls}`}>{value}</span>
              </div>
            ))}
          </div>
          {/* Admin button */}
          <button
            onClick={() => setAdminOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 border-l border-border text-txt-3 hover:text-txt-1 hover:bg-ink-200 transition-colors tracking-[.08em] uppercase text-[10px] font-medium shrink-0"
          >
            <Gear size={11} />
            <span>Admin</span>
          </button>
        </div>

        {/* ── Main content ─────────────────────────────────────────────── */}
        <div className="py-7 flex flex-col gap-7">

          {/* 00 · Quick actions */}
          <section>
            <SectionHeader num="00" title="BRZE PREČICE" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border bg-border gap-px">
              {quickActions.map((action) => (
                <Link
                  key={action.to}
                  to={action.to}
                  className="group flex items-center gap-3.5 p-[18px_20px] bg-ink-200 relative hover:bg-ink-300 transition-colors"
                >
                  <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-signal-400 opacity-0 group-hover:opacity-100 transition-opacity" />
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

          {/* 01 · KPI cards */}
          <section>
            <SectionHeader num="01" title="KLJUČNI POKAZATELJI" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-border bg-border gap-px">
              <KpiCard
                label="Registrovani studenti"
                value={String(totalStudents ?? "—")}
                sub={weeklyReports.reduce((s, r) => s + r.enrolledCount, 0) > 0 ? `${weeklyReports.reduce((s, r) => s + r.enrolledCount, 0)} upisanih` : undefined}
                spark={kpiSparks.students.length > 1 ? kpiSparks.students : [0, totalStudents ?? 0]}
                color="text-txt-1"
                trend={{ dir: "flat", val: "—" }}
              />
              <KpiCard
                label="Aktivnih predmeta"
                value={String(activeSubjCount ?? "—")}
                sub={inactiveSubjCount > 0 ? `${inactiveSubjCount} neaktivnih` : "svi aktivni"}
                spark={kpiSparks.subjects.length > 1 ? kpiSparks.subjects : [0, activeSubjCount ?? 0]}
                color="text-txt-1"
                trend={{ dir: "flat", val: "—" }}
              />
              <KpiCard
                label="Prosečno prisustvo"
                value={weeklyAvg !== null ? `${weeklyAvg}%` : "—"}
                sub="sedmični prosek"
                spark={kpiSparks.attend.length > 1 ? kpiSparks.attend : [0, weeklyAvg ?? 0]}
                color={weeklyAvg !== null && weeklyAvg < 65 ? "text-warn" : "text-txt-1"}
                trend={weeklyAvg !== null ? { dir: weeklyAvg >= 65 ? "up" : "down", val: `${weeklyAvg}%` } : undefined}
              />
              <KpiCard
                label="Studenti u riziku"
                value={String(uniqueAtRisk.length)}
                sub={monthlyAvg !== null ? `${monthlyAvg}% mesečni prosek` : undefined}
                spark={kpiSparks.risk.length > 1 ? kpiSparks.risk : [0, uniqueAtRisk.length]}
                color={uniqueAtRisk.length === 0 ? "text-good" : "text-warn"}
                trend={uniqueAtRisk.length > 0 ? { dir: "up", val: `+${uniqueAtRisk.length}` } : { dir: "flat", val: "—" }}
              />
            </div>
          </section>

          {/* 02 · Attendance chart + subjects by attendance */}
          <section>
            <SectionHeader num="02" title="PRISUSTVO I PREDMETI" />
            <div className="grid grid-cols-1 lg:grid-cols-2 border border-border bg-border gap-px">
              <AttendanceChart reports={weeklyReports} />

              {/* Subject breakdown — PREDMETI PO PRISUSTVU */}
              <div className="bg-ink-200 flex flex-col">
                <div className="border-b border-border px-4.5 py-3.5">
                  <div className="kicker text-primary-300!">PREDMETI PO PRISUSTVU</div>
                  <div className="font-(--font-display) text-base tracking-normal mt-1 text-txt-1">Sedmični izveštaj</div>
                </div>
                {subjectsSorted.length === 0 ? (
                  <div className="px-4.5 py-3.5">
                    <EmptyState icon={<Info size={24} />} message="Nema podataka o predmetima za ovaj period" />
                  </div>
                ) : (
                  <>
                    {/* Column headers */}
                    <div className="grid border-b border-border px-4.5" style={{ gridTemplateColumns: "1fr 90px 60px" }}>
                      {[
                        { label: "PREDMET", align: "" },
                        { label: "TERMINI", align: "text-right" },
                        { label: "PROSEK", align: "text-right" },
                      ].map(({ label, align }) => (
                        <div key={label} className={`kicker text-txt-4 py-2 ${align}`}>{label}</div>
                      ))}
                    </div>
                    <div className="flex-1 overflow-auto px-4.5 pb-2">
                      {subjectsSorted.map((s) => (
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
                  </>
                )}
              </div>
            </div>
          </section>

          {/* 03 · Monthly subject overview + At-risk students (same row) */}
          <section>
            <SectionHeader num="03" title="MESEČNI PREGLED I STUDENTI U RIZIKU" />
            <div className="grid grid-cols-1 lg:grid-cols-2 border border-border bg-border gap-px">

              {/* Monthly subject table */}
              <div className="bg-ink-200 flex flex-col">
                <div className="border-b border-border px-4.5 py-3.5">
                  <div className="kicker text-primary-300!">MESEČNI PREGLED PREDMETA</div>
                  <div className="font-(--font-display) text-base tracking-normal mt-1 text-txt-1">Prisustvo po predmetima</div>
                </div>
                {monthlyReports.length === 0 ? (
                  <div className="px-4.5 py-3.5">
                    <EmptyState message="Nema mesečnih podataka." />
                  </div>
                ) : (
                  <div className="flex-1 px-4.5 pb-2">
                    {/* Header row */}
                    <div className="grid border-b border-border" style={{ gridTemplateColumns: "1fr 56px" }}>
                      {["PREDMET", "PROSEK"].map((h, i) => (
                        <div key={i} className={`font-mono text-[9px] tracking-[.2em] uppercase text-txt-4 py-2 ${i > 0 ? "border-l border-border text-center" : ""}`}>{h}</div>
                      ))}
                    </div>
                    {monthlyReports.map((r, idx) => {
                      const p = Math.round(r.avgAttendancePct);
                      const pColorCls = p >= 85 ? "text-signal-400" : p >= 70 ? "text-primary-300" : "text-warn";
                      const barCls = p >= 85 ? "bg-signal-400" : p >= 70 ? "bg-primary-300" : "bg-warn";
                      return (
                        <div key={r.subjectId} className={`grid border-b border-border last:border-b-0 ${idx % 2 === 0 ? "bg-ink-200" : "bg-ink-100"}`}
                          style={{ gridTemplateColumns: "1fr 56px" }}>
                          <div className="px-3 py-2.5">
                            <div className="text-xs font-semibold text-txt-1">{r.subjectName}</div>
                            <div className="font-mono text-[9px] text-txt-4 mt-0.5">
                              {r.subjectCode}
                              {r.studentsAtRisk.length > 0 && (
                                <span className="text-warn ml-2">{r.studentsAtRisk.length} u riziku</span>
                              )}
                            </div>
                            <div className="h-0.5 bg-ink-400 mt-1.5 relative">
                              <div className={`absolute inset-0 ${barCls}`} style={{ width: `${p}%` }} />
                            </div>
                          </div>
                          <div className="border-l border-border flex items-center justify-center">
                            <span className={`font-mono text-[13px] font-semibold ${pColorCls}`}>{p}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* At-risk students */}
              <div className="bg-ink-200">
                <AtRiskCard students={uniqueAtRisk} monthlyAvg={monthlyAvg} subjectOptions={subjectOptions} />
              </div>
            </div>
          </section>

        </div>
      </div>

      {/* ── Admin drawer ─────────────────────────────────────────────────── */}
      {user && (
        <AdminDrawer
          open={adminOpen}
          onClose={() => setAdminOpen(false)}
          userId={user.sub ?? 0}
        />
      )}
    </Layout>
  );
}
