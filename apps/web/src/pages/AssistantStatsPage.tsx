import { useEffect, useState, useCallback } from "react";
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement,
  PointElement, LineElement,
  Title, Tooltip, Legend, Filler,
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import Layout from "../components/Layout";
import { SubjectSelector } from "../components/ui/SubjectSelector";
import { Spinner } from "../components/ui/Spinner";
import { attendanceService } from "../services/attendanceService";
import type { AttendanceStats, AttendanceMatrix } from "../types";
import { Icons } from "../components/icons/LayoutIcons";

ChartJS.register(
  CategoryScale, LinearScale, BarElement,
  PointElement, LineElement,
  Title, Tooltip, Legend, Filler,
);

// ── Helpers ──────────────────────────────────────────────────────────────────

function pct(count: number | null, total: number) {
  return total > 0 ? Math.round((count ?? 0 / total) * 100) : 0;
}

function heatColor(ratio: number): string {
  // 0 → absent gray,  >0 → green spectrum
  if (ratio === 0) return "#f1f5f9";      // absent
  if (ratio <= 0.4) return "#bbf7d0";    // light green
  if (ratio <= 0.7) return "#4ade80";    // mid green
  return "#16a34a";                       // deep green
}

function getPrimary(shade: number) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(`--color-primary-${shade}`).trim() || "#6d28d9";
}

// ── Sub-components ────────────────────────────────────────────────────────────

function KpiCard({ label, value, sub, color, delay = 0 }: { label: string; value: string | number; sub?: string; color: string; delay?: number }) {
  return (
    <div className="card card-hover text-center py-5" style={{ animation: "var(--animate-count-up)", animationDelay: `${delay}ms` }}>
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      <p className="text-xs text-gray-500 mt-2 uppercase tracking-wider font-medium">{label}</p>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-sm font-semibold text-gray-700 mb-4">{children}</h3>
  );
}

// ── Heat Map ──────────────────────────────────────────────────────────────────

function HeatMap({ matrix }: { matrix: AttendanceMatrix }) {
  const { sessionNumbers, rows, totalSessions } = matrix;

  if (rows.length === 0 || sessionNumbers.length === 0) {
    return <p className="text-sm text-gray-400 text-center py-6">Nema podataka za prikaz.</p>;
  }

  const CELL = 28;
  const LABEL_W = 160;
  const HEAD_H = 36;
  const svgW = LABEL_W + sessionNumbers.length * CELL + 60;
  const svgH = HEAD_H + rows.length * CELL + 8;

  return (
    <div className="overflow-x-auto">
      <svg width={svgW} height={svgH} style={{ display: "block", minWidth: svgW }}>
        {/* Session number headers */}
        {sessionNumbers.map((sn, ci) => (
          <text
            key={`h-${sn}`}
            x={LABEL_W + ci * CELL + CELL / 2}
            y={HEAD_H - 8}
            textAnchor="middle"
            fontSize={10}
            fill="#94a3b8"
            fontFamily="monospace"
          >
            T{sn}
          </text>
        ))}

        {/* Rows */}
        {rows.map((row, ri) => {
          const ratio = pct(row.totalCount, totalSessions);
          const y = HEAD_H + ri * CELL;
          return (
            <g key={row.studentId}>
              {/* Student label */}
              <text
                x={LABEL_W - 8}
                y={y + CELL / 2 + 4}
                textAnchor="end"
                fontSize={10}
                fill="#475569"
                fontFamily="system-ui"
              >
                {row.lastName} {row.firstName[0]}.
              </text>

              {/* Session cells */}
              {sessionNumbers.map((sn, ci) => {
                const present = row.sessions[sn] ?? false;
                const cx = LABEL_W + ci * CELL;
                return (
                  <g key={`${row.studentId}-${sn}`}>
                    <rect
                      x={cx + 2}
                      y={y + 2}
                      width={CELL - 4}
                      height={CELL - 4}
                      rx={4}
                      fill={present ? heatColor(1) : "#f1f5f9"}
                      stroke={present ? "#16a34a" : "#e2e8f0"}
                      strokeWidth={0.5}
                    />
                    {present && (
                      <polyline
                        points={`${cx + 8},${y + CELL / 2 + 1} ${cx + CELL / 2 - 1},${y + CELL - 8} ${cx + CELL - 6},${y + 8}`}
                        fill="none"
                        stroke="#fff"
                        strokeWidth={1.5}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </g>
                );
              })}

              {/* Percentage badge */}
              <text
                x={LABEL_W + sessionNumbers.length * CELL + 6}
                y={y + CELL / 2 + 4}
                fontSize={10}
                fill={ratio >= 70 ? "#16a34a" : ratio >= 40 ? "#d97706" : "#dc2626"}
                fontWeight="600"
                fontFamily="monospace"
              >
                {ratio}%
              </text>
            </g>
          );
        })}

        {/* Column separators */}
        {sessionNumbers.map((_, ci) => (
          <line
            key={`sep-${ci}`}
            x1={LABEL_W + ci * CELL}
            y1={HEAD_H}
            x2={LABEL_W + ci * CELL}
            y2={HEAD_H + rows.length * CELL}
            stroke="#f1f5f9"
            strokeWidth={1}
          />
        ))}
      </svg>
    </div>
  );
}

// ── Distribution bars (client-computed) ───────────────────────────────────────

function DistributionChart({ matrix }: { matrix: AttendanceMatrix }) {
  const { rows, totalSessions } = matrix;
  if (rows.length === 0) return null;

  // Bucket into 0-10%, 10-20%, ..., 90-100%
  const buckets = Array(10).fill(0);
  rows.forEach((r) => {
    const p = pct(r.totalCount, totalSessions);
    const bucket = Math.min(9, Math.floor(p / 10));
    buckets[bucket]++;
  });
  const labels = buckets.map((_, i) => `${i * 10}–${i * 10 + 10}%`);
  const maxBucket = Math.max(...buckets, 1);

  const p700 = getPrimary(700);
  const p200 = getPrimary(200);

  const data = {
    labels,
    datasets: [{
      label: "Studenti",
      data: buckets,
      backgroundColor: buckets.map((_, i) => (i * 10 >= 70 ? p700 : p200)),
      borderRadius: 6,
    }],
  };

  return (
    <Bar
      data={data}
      options={{
        responsive: true,
        plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.y} studenata` } } },
        scales: {
          y: { beginAtZero: true, max: maxBucket + 1, ticks: { stepSize: 1 }, grid: { color: "#f1f5f9" } },
          x: { grid: { display: false }, ticks: { font: { size: 10 } } },
        },
      }}
    />
  );
}

// ── Trend line (prisustvo po terminu + kumulativ) ─────────────────────────────

function TrendChart({ stats }: { stats: AttendanceStats }) {
  if (stats.perSession.length === 0) return null;

  const p700 = getPrimary(700);
  const p400 = getPrimary(400);

  const labels = stats.perSession.map((s) => `T${s.sessionNumber}`);
  const counts = stats.perSession.map((s) => parseInt(s.count));
  const enrolled = stats.totalStudents;

  // Running average
  const runningAvg = counts.map((_, i) => {
    const slice = counts.slice(0, i + 1);
    return Math.round(slice.reduce((a, b) => a + b, 0) / slice.length);
  });

  const data = {
    labels,
    datasets: [
      {
        label: "Prisutnih studenata",
        data: counts,
        borderColor: p700,
        backgroundColor: p700 + "22",
        fill: true,
        tension: 0.35,
        pointRadius: 4,
        pointBackgroundColor: p700,
      },
      {
        label: "Pokretni prosek",
        data: runningAvg,
        borderColor: p400,
        backgroundColor: "transparent",
        borderDash: [4, 4],
        tension: 0.35,
        pointRadius: 0,
      },
    ],
  };

  return (
    <Line
      data={data}
      options={{
        responsive: true,
        plugins: {
          legend: { position: "bottom", labels: { font: { size: 11 }, boxWidth: 12 } },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = ctx.parsed.y;
                return ` ${ctx.dataset.label}: ${v} (${pct(v, enrolled)}%)`;
              },
            },
          },
        },
        scales: {
          y: { beginAtZero: true, max: enrolled + 1, ticks: { stepSize: 1 }, grid: { color: "#f1f5f9" } },
          x: { grid: { display: false } },
        },
      }}
    />
  );
}

// ── Top / Bottom performers ───────────────────────────────────────────────────

function PerformerTable({ stats, matrix }: { stats: AttendanceStats; matrix: AttendanceMatrix | null }) {
  if (stats.perStudent.length === 0) return null;

  const sorted = [...stats.perStudent].map((s) => ({
    ...s,
    count: parseInt(s.count),
    ratio: pct(parseInt(s.count), stats.totalSessions),
  })).sort((a, b) => b.ratio - a.ratio);

  const TOP = 5;
  const top = sorted.slice(0, TOP);
  const bottom = sorted.slice(-TOP).reverse();

  const Row = ({ s, rank, good }: { s: typeof sorted[0]; rank: number; good: boolean }) => (
    <div className="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${good ? "bg-emerald-100 text-emerald-700" : "bg-red-50 text-red-500"}`}>
        {rank}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">{s.lastName} {s.firstName}</p>
        <p className="text-xs text-gray-400 font-mono">{s.indexNumber}</p>
      </div>
      <div className="text-right shrink-0">
        <p className={`text-sm font-bold ${good ? "text-emerald-600" : "text-red-500"}`}>{s.ratio}%</p>
        <p className="text-xs text-gray-400">{s.count}/{stats.totalSessions}</p>
      </div>
    </div>
  );

  return (
    <div className="grid sm:grid-cols-2 gap-4">
      <div className="card">
        <SectionTitle>
          <span className="flex items-center gap-1.5">
            {Icons.barChart}
            Najprisutniji studenti
          </span>
        </SectionTitle>
        {top.map((s, i) => <Row key={s.indexNumber} s={s} rank={i + 1} good />)}
      </div>
      <div className="card">
        <SectionTitle>
          <span className="flex items-center gap-1.5">
            {Icons.users}
            Često odsutni studenti
          </span>
        </SectionTitle>
        {bottom.map((s, i) => <Row key={s.indexNumber} s={s} rank={i + 1} good={false} />)}
      </div>
    </div>
  );
}

// ── Comparison: session average vs 70% threshold ─────────────────────────────

function ComparisonBar({ stats }: { stats: AttendanceStats }) {
  if (stats.perStudent.length === 0) return null;

  const p700 = getPrimary(700);
  const students = stats.perStudent.map((s) => ({
    label: `${s.lastName} ${s.firstName[0]}.`,
    count: parseInt(s.count),
    ratio: pct(parseInt(s.count), stats.totalSessions),
  })).sort((a, b) => b.ratio - a.ratio);

  const THRESHOLD = 70;
  const above = students.filter((s) => s.ratio >= THRESHOLD).length;
  const below = students.length - above;

  const data = {
    labels: students.map((s) => s.label),
    datasets: [
      {
        label: "Prisustvo (%)",
        data: students.map((s) => s.ratio),
        backgroundColor: students.map((s) => s.ratio >= THRESHOLD ? p700 : "#fca5a5"),
        borderRadius: 4,
      },
    ],
  };

  return (
    <>
      <div className="flex gap-4 mb-4 text-sm">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: p700 }} />
          <span className="text-gray-600">Ispunili normu: <strong>{above}</strong></span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-sm bg-red-300 inline-block" />
          <span className="text-gray-600">Ispod 70%: <strong>{below}</strong></span>
        </span>
      </div>
      <div style={{ height: Math.max(220, students.length * 22) }}>
        <Bar
          data={data}
          options={{
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { callbacks: { label: (ctx) => ` ${ctx.parsed.x}% (${students[ctx.dataIndex].count}/${stats.totalSessions} termina)` } },
            },
            scales: {
              x: {
                beginAtZero: true,
                max: 100,
                ticks: { callback: (v) => `${v}%`, font: { size: 10 } },
                grid: { color: "#f1f5f9" },
              },
              y: { grid: { display: false }, ticks: { font: { size: 10 } } },
            },
          }}
        />
      </div>
      {/* 70% reference annotation line — drawn as SVG overlay note */}
      <p className="text-xs text-gray-400 mt-2 text-center">Tamno = ispunio prag od 70% prisustva</p>
    </>
  );
}

// ── Full per-student table ────────────────────────────────────────────────────

function StudentTable({ stats }: { stats: AttendanceStats }) {
  const [sortKey, setSortKey] = useState<"name" | "count" | "ratio">("ratio");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [search, setSearch] = useState("");

  const rows = stats.perStudent
    .map((s) => ({
      ...s,
      count: parseInt(s.count),
      ratio: pct(parseInt(s.count), stats.totalSessions),
    }))
    .filter((s) =>
      !search ||
      `${s.lastName} ${s.firstName}`.toLowerCase().includes(search.toLowerCase()) ||
      s.indexNumber.includes(search),
    )
    .sort((a, b) => {
      let v = 0;
      if (sortKey === "name") v = `${a.lastName}${a.firstName}`.localeCompare(`${b.lastName}${b.firstName}`);
      else if (sortKey === "count") v = a.count - b.count;
      else v = a.ratio - b.ratio;
      return sortDir === "desc" ? -v : v;
    });

  const toggle = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "desc" ? "asc" : "desc"));
    else { setSortKey(key); setSortDir("desc"); }
  };

  const Th = ({ k, children }: { k: typeof sortKey; children: React.ReactNode }) => (
    <th
      className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider cursor-pointer select-none hover:text-gray-600"
      onClick={() => toggle(k)}
    >
      {children} {sortKey === k ? (sortDir === "desc" ? "↓" : "↑") : ""}
    </th>
  );

  return (
    <div className="card overflow-hidden p-0">
      <div className="px-4 py-3 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3">
        <h3 className="text-sm font-semibold text-gray-700 flex-1">Detaljna lista studenata</h3>
        <input
          className="input-field text-sm sm:w-52"
          placeholder="Pretraga po imenu / indeksu..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider w-8">#</th>
              <Th k="name">Student</Th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Indeks</th>
              <Th k="count">Prisustvo</Th>
              <Th k="ratio">%</Th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {rows.length === 0 && (
              <tr><td colSpan={6} className="text-center py-8 text-gray-400 text-sm">Nema rezultata.</td></tr>
            )}
            {rows.map((s, i) => {
              const ok = s.ratio >= 70;
              const warn = s.ratio >= 50 && !ok;
              return (
                <tr key={i} className="hover:bg-gray-50/70 transition-all duration-150" style={{ animation: "var(--animate-slide-in-right)", animationDelay: `${i * 20}ms` }}>
                  <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{s.lastName} {s.firstName}</td>
                  <td className="px-4 py-3 font-mono text-gray-500 text-xs">{s.indexNumber}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500 font-mono whitespace-nowrap">{s.count}/{stats.totalSessions}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold" style={{ color: ok ? "var(--color-primary-700)" : warn ? "#d97706" : "#dc2626" }}>
                    {s.ratio}%
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                      ok ? "bg-emerald-50 text-emerald-700" : warn ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"
                    }`}>
                      {ok ? "✓ Ispunio" : warn ? "⚠ Rizik" : "✗ Nedovoljno"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function AssistantStatsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [stats, setStats] = useState<AttendanceStats | null>(null);
  const [matrix, setMatrix] = useState<AttendanceMatrix | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "heatmap" | "compare">("overview");

  const load = useCallback(async (id: number) => {
    setLoading(true);
    setStats(null);
    setMatrix(null);
    try {
      const [sRes, mRes] = await Promise.all([
        attendanceService.getStats(id),
        attendanceService.getMatrix(id),
      ]);
      setStats(sRes.data);
      setMatrix(mRes.data);
    } catch {
      // silently fail — user sees empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (subjectId) load(subjectId);
  }, [subjectId, load]);

  const avgAttendance = stats && stats.totalSessions > 0 && stats.perStudent.length > 0
    ? pct(
        stats.perStudent.reduce((sum, s) => sum + parseInt(s.count), 0) / stats.perStudent.length,
        stats.totalSessions,
      )
    : 0;

  const passing = stats
    ? stats.perStudent.filter((s) => pct(parseInt(s.count), stats.totalSessions) >= 70).length
    : 0;

  const tabs = [
    { key: "overview", label: "Pregled" },
    { key: "heatmap",  label: "Heat mapa" },
    { key: "compare",  label: "Poređenje" },
  ] as const;

  return (
    <Layout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3" style={{ animation: "var(--animate-fade-in-up)" }}>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Statistike prisustva</h2>
            <p className="text-sm text-gray-400">Detaljna analiza po predmetu</p>
          </div>
          <SubjectSelector value={subjectId} onChange={setSubjectId} role="assistant" className="sm:w-64" />
        </div>

        {/* Empty / loading states */}
        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <svg className="mx-auto mb-3 opacity-30" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 19v-6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2zm0 0V9a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v10m-6 0a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2m0 0V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2z"/></svg>
            Odaberite predmet da vidite statistike
          </div>
        )}

        {subjectId && loading && (
          <div className="text-center text-gray-400 py-16 card">
            <Spinner className="mx-auto mb-2" />
            Učitavanje statistika...
          </div>
        )}

        {subjectId && !loading && stats && (
          <>
            {/* Tabela prisustva po studentu — uvek na vrhu stranice statistike */}
            <div style={{ animation: "var(--animate-fade-in-up)" }}>
              <StudentTable stats={stats} />
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiCard label="Upisanih studenata" value={matrix?.enrolledCount ?? stats.totalStudents} color="text-primary-700" delay={0} />
              <KpiCard label="Termina održano" value={stats.totalSessions} color="text-sky-600" delay={80} />
              <KpiCard
                label="Prosečno prisustvo"
                value={`${avgAttendance}%`}
                sub={`${stats.totalAttendances} ukupno`}
                color={avgAttendance >= 70 ? "text-emerald-600" : "text-amber-600"}
                delay={160}
              />
              <KpiCard
                label="Ispunili normu (70%)"
                value={passing}
                sub={`od ${stats.perStudent.length} studenata`}
                color={passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"}
                delay={240}
              />
            </div>

            {/* Tab bar */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
              {tabs.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    activeTab === t.key
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* ── Tab: Pregled ── */}
            {activeTab === "overview" && (
              <div style={{ animation: "var(--animate-fade-in-up)" }}>
              <div className="space-y-5">
                {stats.perSession.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="card">
                      <SectionTitle>Trend prisustva po terminu</SectionTitle>
                      <TrendChart stats={stats} />
                    </div>
                    <div className="card">
                      <SectionTitle>Distribucija prisustva studenata</SectionTitle>
                      <p className="text-xs text-gray-400 mb-4">Broj studenata po procentu prisustva — tamno = ispunili 70%</p>
                      <DistributionChart matrix={matrix!} />
                    </div>
                  </div>
                )}

                {stats.perStudent.length > 0 && (
                  <PerformerTable stats={stats} matrix={matrix} />
                )}
              </div>
            </div>
            )}

            {/* ── Tab: Heat mapa ── */}
            {activeTab === "heatmap" && matrix && (
              <div className="card" style={{ animation: "var(--animate-blur-in)" }}>
                <SectionTitle>Matrica prisustva — student × termin</SectionTitle>
                <p className="text-xs text-gray-400 mb-5">
                  Zeleno = prisustvovao · Sivo = odsutan · % prikazan desno od svakog studenta
                </p>
                <HeatMap matrix={matrix} />
                {matrix.rows.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded inline-block" style={{ background: "#16a34a" }} />
                      Prisustvovao
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded inline-block bg-slate-100 border border-slate-200" />
                      Odsutan
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* ── Tab: Poređenje ── */}
            {activeTab === "compare" && (
              <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
                <SectionTitle>Poređenje studenata — prisustvo vs 70% prag</SectionTitle>
                {stats.perStudent.length > 0 ? (
                  <ComparisonBar stats={stats} />
                ) : (
                  <p className="text-sm text-gray-400 text-center py-6">Nema podataka.</p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
