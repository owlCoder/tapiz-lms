// Komparacija između dva predmeta — prisustvo, at-risk studenti, trendovi.
import { useState, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { useAttendanceStats, useAttendanceMatrix, useMySubjects } from "../../hooks/useQueries";
import { GitCompare, BarChart, Alert, CheckCircle } from "../../components/icons";
import { pct } from "../../utils/math";
import { Line, Bar } from "react-chartjs-2";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import type { Subject } from "../../models/subjects/Subject";
import { SectionTitle } from "../../components/shared/SectionTitle";

// ── helpers ───────────────────────────────────────────────────────────────────

function getPrimary(shade: number) {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-primary-${shade}`)
      .trim() || "#6d28d9"
  );
}

function resolveEnrolled(stats: AttendanceStats): number {
  // Check for array first
  if (Array.isArray(stats.totalStudents) && stats.totalStudents.length > 0) {
    const first = stats.totalStudents[0];
    return Number((first as { count: string })?.count ?? 0);
  }
  if (typeof stats.totalStudents === "number") return stats.totalStudents;
  return 0;
}

function avgAttendancePct(stats: AttendanceStats): number {
  if (stats.totalSessions === 0 || stats.perStudent.length === 0) return 0;
  const total = stats.perStudent.reduce((s, st) => s + parseInt(st.count), 0);
  return pct(total / stats.perStudent.length, stats.totalSessions);
}

function atRiskCount(stats: AttendanceStats, threshold: number): number {
  return stats.perStudent.filter(
    (s) => stats.totalSessions - parseInt(s.count) > threshold,
  ).length;
}

// ── Sub-components ─────────────────────────────────────────────────────────────

interface SubjectPickerProps {
  label: string;
  value: number | null;
  onChange: (id: number, sub: Subject) => void;
  subjects: Subject[];
  exclude?: number | null;
  color: string;
}

function SubjectPicker({ label, value, onChange, subjects, exclude, color }: SubjectPickerProps) {
  const available = subjects.filter((s) => s.id !== exclude);
  return (
    <div className="flex-1 min-w-0">
      <p className={`text-xs font-semibold uppercase tracking-wider mb-1.5 ${color}`}>{label}</p>
      <select
        className="input-field text-sm w-full"
        value={value ?? ""}
        onChange={(e) => {
          const id = parseInt(e.target.value);
          const found = subjects.find((s) => s.id === id);
          if (found) onChange(id, found);
        }}
      >
        <option value="">— Odaberite predmet —</option>
        {available.map((s) => (
          <option key={s.id} value={s.id}>
            [{s.code}] {s.name}
          </option>
        ))}
      </select>
    </div>
  );
}

interface KpiCompareRowProps {
  labelA: string;
  labelB: string;
  valueA: string | number;
  valueB: string | number;
  betterFn?: (a: number, b: number) => "a" | "b" | "tie";
  numA?: number;
  numB?: number;
}

function KpiCompareRow({ labelA, labelB, valueA, valueB, betterFn, numA = 0, numB = 0 }: KpiCompareRowProps) {
  const winner = betterFn ? betterFn(numA, numB) : "tie";
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5 border-b border-gray-100 last:border-0">
      <div className={`text-right font-semibold text-base ${winner === "a" ? "text-emerald-600" : "text-gray-700"}`}>
        {valueA}
        {winner === "a" && <CheckCircle size={13} className="inline ml-1 text-emerald-500" />}
      </div>
      <div className="text-xs text-gray-400 text-center leading-tight min-w-22.5">
        <div>{labelA}</div>
        <div className="text-gray-300">vs</div>
        <div>{labelB}</div>
      </div>
      <div className={`text-left font-semibold text-base ${winner === "b" ? "text-emerald-600" : "text-gray-700"}`}>
        {winner === "b" && <CheckCircle size={13} className="inline mr-1 text-emerald-500" />}
        {valueB}
      </div>
    </div>
  );
}

interface TrendCompareChartProps {
  statsA: AttendanceStats;
  statsB: AttendanceStats;
  nameA: string;
  nameB: string;
}

function TrendCompareChart({ statsA, statsB, nameA, nameB }: TrendCompareChartProps) {
  const p700 = getPrimary(700);
  const amber = "#f59e0b";

  const maxLen = Math.max(statsA.perSession.length, statsB.perSession.length);
  const labels = Array.from({ length: maxLen }, (_, i) => `T${i + 1}`);

  const enrolledA = resolveEnrolled(statsA);
  const enrolledB = resolveEnrolled(statsB);

  const toPercent = (stats: AttendanceStats, enrolled: number) =>
    stats.perSession.map((s) =>
      enrolled > 0 ? Math.round((parseInt(s.count) / enrolled) * 100) : 0,
    );

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: nameA,
            data: toPercent(statsA, enrolledA),
            borderColor: p700,
            backgroundColor: p700 + "22",
            fill: false,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: p700,
          },
          {
            label: nameB,
            data: toPercent(statsB, enrolledB),
            borderColor: amber,
            backgroundColor: amber + "22",
            fill: false,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: amber,
          },
        ],
      }}
      options={{
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { font: { size: 11 }, boxWidth: 12, color: "rgba(148,163,184,0.9)" },
          },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%` } },
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 105,
            ticks: { callback: (v) => `${v}%`, color: "rgba(148,163,184,0.9)" },
            grid: { color: "rgba(148,163,184,0.2)" },
            border: { color: "rgba(148,163,184,0.9)" },
          },
          x: {
            ticks: { font: { size: 10 }, color: "rgba(148,163,184,0.9)" },
            grid: { color: "rgba(148,163,184,0.2)" },
            border: { color: "rgba(148,163,184,0.9)" },
          },
        },
      }}
    />
  );
}

interface DistCompareChartProps {
  matrixA: AttendanceMatrix;
  matrixB: AttendanceMatrix;
  nameA: string;
  nameB: string;
}

function DistCompareChart({ matrixA, matrixB, nameA, nameB }: DistCompareChartProps) {
  const p700 = getPrimary(700);
  const amber = "#f59e0b";

  const toBuckets = (matrix: AttendanceMatrix) => {
    const buckets = Array(5).fill(0);
    matrix.rows.forEach((r) => {
      const p = matrix.totalSessions > 0 ? (r.totalCount / matrix.totalSessions) * 100 : 0;
      buckets[Math.min(4, Math.floor(p / 20))]++;
    });
    return buckets;
  };

  const labels = ["0–20%", "20–40%", "40–60%", "60–80%", "80–100%"];

  return (
    <Bar
      data={{
        labels,
        datasets: [
          { label: nameA, data: toBuckets(matrixA), backgroundColor: p700 + "cc", borderRadius: 4 },
          { label: nameB, data: toBuckets(matrixB), backgroundColor: amber + "cc", borderRadius: 4 },
        ],
      }}
      options={{
        responsive: true,
        plugins: {
          legend: {
            position: "bottom",
            labels: { font: { size: 11 }, boxWidth: 12, color: "rgba(148,163,184,0.9)" },
          },
          tooltip: { callbacks: { label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y} studenata` } },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { stepSize: 1, color: "rgba(148,163,184,0.9)" },
            grid: { color: "rgba(148,163,184,0.2)" },
            border: { color: "rgba(148,163,184,0.9)" },
          },
          x: {
            ticks: { color: "rgba(148,163,184,0.9)" },
            grid: { display: false },
            border: { color: "rgba(148,163,184,0.9)" },
          },
        },
      }}
    />
  );
}

interface AtRiskTableProps {
  stats: AttendanceStats;
  threshold: number;
  colorClass: string;
}

function AtRiskTable({ stats, threshold, colorClass }: AtRiskTableProps) {
  const atRisk = stats.perStudent
    .filter((s) => stats.totalSessions - parseInt(s.count) > threshold)
    .sort((a, b) => parseInt(a.count) - parseInt(b.count))
    .slice(0, 8);

  if (atRisk.length === 0) {
    return (
      <div className="text-center py-6 text-gray-400 text-sm">
        <CheckCircle size={24} className="mx-auto mb-2 text-emerald-400" />
        Svi studenti su u normi ✓
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      {atRisk.map((s) => {
        const absences = stats.totalSessions - parseInt(s.count);
        const pctVal = stats.totalSessions > 0 ? Math.round((parseInt(s.count) / stats.totalSessions) * 100) : 0;
        return (
          <div key={s.indexNumber} className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-100">
            <div>
              <p className="text-xs font-medium text-gray-800">{s.firstName} {s.lastName}</p>
              <p className="text-[10px] text-gray-500">{s.smer}/{s.indexNumber}</p>
            </div>
            <div className="text-right">
              <span className={`text-xs font-bold ${colorClass}`}>{absences} izost.</span>
              <p className="text-[10px] text-gray-400">{pctVal}% prisustva</p>
            </div>
          </div>
        );
      })}
      {stats.perStudent.filter((s) => stats.totalSessions - parseInt(s.count) > threshold).length > 8 && (
        <p className="text-xs text-gray-400 text-center pt-1">
          + još {stats.perStudent.filter((s) => stats.totalSessions - parseInt(s.count) > threshold).length - 8} studenata
        </p>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function SubjectComparisonPage() {
  const { data: subjects = [] } = useMySubjects();

  const [subjectA, setSubjectA] = useState<Subject | null>(null);
  const [subjectB, setSubjectB] = useState<Subject | null>(null);

  const { data: statsA, isLoading: loadingA } = useAttendanceStats(subjectA?.id ?? null);
  const { data: statsB, isLoading: loadingB } = useAttendanceStats(subjectB?.id ?? null);
  const { data: matrixA } = useAttendanceMatrix(subjectA?.id ?? null);
  const { data: matrixB } = useAttendanceMatrix(subjectB?.id ?? null);

  const loading = loadingA || loadingB;
  const ready = !!statsA && !!statsB && !!subjectA && !!subjectB;

  const kpiData = useMemo(() => {
    if (!statsA || !statsB || !subjectA || !subjectB) return null;
    const threshA = subjectA.absenceThreshold;
    const threshB = subjectB.absenceThreshold;
    return {
      avgA: avgAttendancePct(statsA),
      avgB: avgAttendancePct(statsB),
      enrolledA: resolveEnrolled(statsA),
      enrolledB: resolveEnrolled(statsB),
      sessionsA: statsA.totalSessions,
      sessionsB: statsB.totalSessions,
      atRiskA: atRiskCount(statsA, threshA),
      atRiskB: atRiskCount(statsB, threshB),
      threshA,
      threshB,
    };
  }, [statsA, statsB, subjectA, subjectB]);

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<GitCompare size={18} className="text-primary-600 mt-1" />}
          title="Komparacija predmeta"
          subtitle="Poređenje analitike prisustva između dva predmeta"
        />

        {/* Subject pickers */}
        <div className="card">
          <p className="text-xs text-gray-500 mb-3">Odaberite dva predmeta za poređenje</p>
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <SubjectPicker
              label="Predmet A"
              value={subjectA?.id ?? null}
              onChange={(_, s) => setSubjectA(s)}
              subjects={subjects}
              exclude={subjectB?.id}
              color="text-primary-700"
            />
            <div className="flex items-center justify-center pb-2">
              <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                <GitCompare size={14} className="text-gray-400" />
              </div>
            </div>
            <SubjectPicker
              label="Predmet B"
              value={subjectB?.id ?? null}
              onChange={(_, s) => setSubjectB(s)}
              subjects={subjects}
              exclude={subjectA?.id}
              color="text-amber-600"
            />
          </div>
        </div>

        {/* Empty state */}
        {(!subjectA || !subjectB) && (
          <div className="card text-center py-16 text-gray-400">
            <GitCompare size={40} className="mx-auto mb-3 opacity-30" />
            <p>Odaberite oba predmeta da biste videli poređenje</p>
          </div>
        )}

        {/* Loading */}
        {subjectA && subjectB && loading && (
          <div className="card text-center py-16 text-gray-400">
            <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Učitavanje podataka...
          </div>
        )}

        {/* Results */}
        {ready && !loading && kpiData && (
          <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>

            {/* Headers */}
            <div className="grid grid-cols-2 gap-4">
              <div className="card border-l-4 border-primary-500 py-3">
                <p className="text-xs text-primary-600 font-semibold uppercase tracking-wider">Predmet A</p>
                <p className="font-semibold text-gray-900 text-sm mt-0.5">{subjectA.name}</p>
                <p className="text-xs text-gray-400">[{subjectA.code}]</p>
              </div>
              <div className="card border-l-4 border-amber-400 py-3">
                <p className="text-xs text-amber-600 font-semibold uppercase tracking-wider">Predmet B</p>
                <p className="font-semibold text-gray-900 text-sm mt-0.5">{subjectB.name}</p>
                <p className="text-xs text-gray-400">[{subjectB.code}]</p>
              </div>
            </div>

            {/* KPI face-off */}
            <div className="card">
              <SectionTitle>Direktno poređenje KPI-jeva</SectionTitle>
              <div className="mt-3 divide-y divide-gray-100">
                <KpiCompareRow
                  labelA="Prosečno prisustvo"
                  labelB="Prosečno prisustvo"
                  valueA={`${kpiData.avgA}%`}
                  valueB={`${kpiData.avgB}%`}
                  numA={kpiData.avgA}
                  numB={kpiData.avgB}
                  betterFn={(a, b) => a > b ? "a" : a < b ? "b" : "tie"}
                />
                <KpiCompareRow
                  labelA="Upisanih studenata"
                  labelB="Upisanih studenata"
                  valueA={kpiData.enrolledA}
                  valueB={kpiData.enrolledB}
                  numA={kpiData.enrolledA}
                  numB={kpiData.enrolledB}
                  betterFn={(a, b) => a > b ? "a" : a < b ? "b" : "tie"}
                />
                <KpiCompareRow
                  labelA="Termina održano"
                  labelB="Termina održano"
                  valueA={kpiData.sessionsA}
                  valueB={kpiData.sessionsB}
                  numA={kpiData.sessionsA}
                  numB={kpiData.sessionsB}
                  betterFn={(a, b) => a > b ? "a" : a < b ? "b" : "tie"}
                />
                <KpiCompareRow
                  labelA={`At-risk (prag ${kpiData.threshA})`}
                  labelB={`At-risk (prag ${kpiData.threshB})`}
                  valueA={kpiData.atRiskA}
                  valueB={kpiData.atRiskB}
                  numA={kpiData.atRiskA}
                  numB={kpiData.atRiskB}
                  betterFn={(a, b) => a < b ? "a" : a > b ? "b" : "tie"}
                />
              </div>
            </div>

            {/* Trend chart */}
            {statsA.perSession.length > 0 && statsB.perSession.length > 0 && (
              <div className="card">
                <SectionTitle>Trend prisustva po terminu (% od upisanih)</SectionTitle>
                <p className="text-xs text-primary-600 mb-4">
                  Procenat prisutnih studenata po terminu za oba predmeta
                </p>
                <TrendCompareChart
                  statsA={statsA}
                  statsB={statsB}
                  nameA={subjectA.name}
                  nameB={subjectB.name}
                />
              </div>
            )}

            {/* Distribution chart */}
            {matrixA && matrixB && (
              <div className="card">
                <SectionTitle>Distribucija prisustva studenata</SectionTitle>
                <p className="text-xs text-primary-600 mb-4">
                  Broj studenata po procentu prisustva (grupisano po 20%)
                </p>
                <DistCompareChart
                  matrixA={matrixA}
                  matrixB={matrixB}
                  nameA={subjectA.name}
                  nameB={subjectB.name}
                />
              </div>
            )}

            {/* At-risk students side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="card">
                <div className="flex items-center gap-2 mb-3">
                  <Alert size={15} className="text-red-500" />
                  <SectionTitle>At-risk studenti — {subjectA.name}</SectionTitle>
                </div>
                <AtRiskTable stats={statsA} threshold={kpiData.threshA} colorClass="text-red-600" />
              </div>
              <div className="card">
                <div className="flex items-center gap-2 mb-3">
                  <Alert size={15} className="text-amber-500" />
                  <SectionTitle>At-risk studenti — {subjectB.name}</SectionTitle>
                </div>
                <AtRiskTable stats={statsB} threshold={kpiData.threshB} colorClass="text-amber-600" />
              </div>
            </div>

            {/* Summary verdict */}
            <div className="card bg-linear-to-r from-primary-50 to-amber-50 border border-primary-100">
              <div className="flex items-start gap-3">
                <BarChart size={18} className="text-primary-600 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-gray-800 mb-1">Zaključak poređenja</p>
                  <p className="text-sm text-gray-600">
                    {kpiData.avgA > kpiData.avgB
                      ? `${subjectA.name} ima bolje prosečno prisustvo (${kpiData.avgA}% vs ${kpiData.avgB}%).`
                      : kpiData.avgA < kpiData.avgB
                      ? `${subjectB.name} ima bolje prosečno prisustvo (${kpiData.avgB}% vs ${kpiData.avgA}%).`
                      : "Oba predmeta imaju jednako prosečno prisustvo."}
                    {" "}
                    {kpiData.atRiskA < kpiData.atRiskB
                      ? `${subjectA.name} ima manje at-risk studenata (${kpiData.atRiskA} vs ${kpiData.atRiskB}).`
                      : kpiData.atRiskA > kpiData.atRiskB
                      ? `${subjectB.name} ima manje at-risk studenata (${kpiData.atRiskB} vs ${kpiData.atRiskA}).`
                      : "Oba predmeta imaju jednak broj at-risk studenata."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
