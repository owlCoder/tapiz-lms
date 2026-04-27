// Komparacija između dva predmeta — prisustvo, at-risk studenti, trendovi.
import { useState, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { EmptyState } from "../../components/shared/EmptyState";
import { Pagination } from "../../components/shared/Pagination";
import { useAttendanceStats, useAttendanceMatrix, useMySubjects } from "../../hooks/useQueries";
import { Compare, BarChart, Alert, CheckCircle, ChevronDown, Info, Users, Calendar, Activity } from "../../components/icons";
import { pct } from "../../utils/math";
import { Line, Bar } from "react-chartjs-2";
import type { AttendanceStats, AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import type { Subject } from "../../models/subjects/Subject";

// ── helpers ───────────────────────────────────────────────────────────────────

function getPrimaryColor(): string {
  const colorVar = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-primary-600')
    .trim();
  return colorVar || '#6d28d9';
}

function resolveEnrolled(stats: AttendanceStats): number {
  if (Array.isArray(stats.totalStudents) && stats.totalStudents.length > 0) {
    const first = stats.totalStudents[0];
    return Number((first as { count: string })?.count ?? 0);
  }
  if (typeof stats.totalStudents === "number") return stats.totalStudents;
  return 0;
}

function calcAvgAttendance(stats: AttendanceStats): number {
  if (stats.totalSessions === 0 || stats.perStudent.length === 0) return 0;
  const total = stats.perStudent.reduce((s, st) => s + parseInt(st.count), 0);
  return pct(total / stats.perStudent.length, stats.totalSessions);
}

function calcAtRiskCount(stats: AttendanceStats, threshold: number): number {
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
  colorClass: string;
}

function SubjectPicker({ label, value, onChange, subjects, exclude, colorClass }: SubjectPickerProps) {
  const available = subjects.filter((s) => s.id !== exclude);
  return (
    <div className="flex-1 min-w-0">
      <label className={`block text-xs font-medium mb-1 ${colorClass}`}>{label}</label>
      <div className="relative">
        <select
          className="input-field text-sm w-full appearance-none pr-8"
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
        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
      </div>
    </div>
  );
}

interface SubjectSummaryCardProps {
  subject: Subject;
  stats: AttendanceStats;
  colorTheme: "primary" | "amber";
}

function SubjectSummaryCard({ subject, stats, colorTheme }: SubjectSummaryCardProps) {
  const enrolled = resolveEnrolled(stats);
  const sessions = stats.totalSessions;
  const avgAttendance = calcAvgAttendance(stats);
  const atRisk = calcAtRiskCount(stats, subject.absenceThreshold);

  const isPrimary = colorTheme === "primary";
  const borderColor = isPrimary ? "border-primary-500" : "border-amber-400";
  const badgeColor = isPrimary ? "bg-primary-50 text-primary-700" : "bg-amber-50 text-amber-700";
  const progressColor = isPrimary ? "bg-primary-600" : "bg-amber-500";

  const attendancePct = Math.round(avgAttendance);
  const attendanceColor = attendancePct >= 80 ? "text-emerald-600" : attendancePct >= 65 ? "text-amber-600" : "text-red-500";

  return (
    <div className={`rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden border-l-4 ${borderColor}`}>
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Predmet {isPrimary ? "A" : "B"}</p>
            <p className="font-semibold text-gray-900 text-base mt-0.5">{subject.name}</p>
            <p className="text-xs text-gray-400">[{subject.code}]</p>
          </div>
          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${badgeColor}`}>
            Prag: {subject.absenceThreshold} izostanka
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
              <Users size={14} className="text-gray-500" />
            </div>
            <div>
              <p className="text-[10px] text-gray-400">Upisani</p>
              <p className="text-sm font-semibold text-gray-800">{enrolled}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gray-100 flex items-center justify-center">
              <Calendar size={14} className="text-gray-500" />
            </div>
            <div>
              <p className="text-[10px] text-gray-400">Termina</p>
              <p className="text-sm font-semibold text-gray-800">{sessions}</p>
            </div>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <p className="text-[10px] text-gray-400">Prosječno prisustvo</p>
            <p className={`text-sm font-bold ${attendanceColor}`}>{attendancePct}%</p>
          </div>
          <div className="h-1.5 rounded-full bg-gray-200 overflow-hidden">
            <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${attendancePct}%` }} />
          </div>
        </div>

        <div className="mt-3 flex justify-between items-center">
          <div className="flex items-center gap-1">
            <Alert size={12} className={atRisk > 0 ? "text-red-500" : "text-gray-400"} />
            <p className="text-[10px] text-gray-500">At-risk studenata</p>
          </div>
          <p className={`text-sm font-bold ${atRisk > 0 ? "text-red-600" : "text-gray-500"}`}>{atRisk}</p>
        </div>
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
  const primaryColor = useMemo(() => getPrimaryColor(), []);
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
            borderColor: primaryColor,
            backgroundColor: primaryColor + "22",
            fill: false,
            tension: 0.35,
            pointRadius: 4,
            pointBackgroundColor: primaryColor,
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
        maintainAspectRatio: true,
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
  const primaryColor = useMemo(() => getPrimaryColor(), []);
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
          { label: nameA, data: toBuckets(matrixA), backgroundColor: primaryColor + "cc", borderRadius: 4 },
          { label: nameB, data: toBuckets(matrixB), backgroundColor: amber + "cc", borderRadius: 4 },
        ],
      }}
      options={{
        responsive: true,
        maintainAspectRatio: true,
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
            ticks: { color: "rgba(148,163,184,0.9)", font: { size: 10 } },
            grid: { display: false },
            border: { color: "rgba(148,163,184,0.9)" },
          },
        },
      }}
    />
  );
}

interface AtRiskListProps {
  stats: AttendanceStats;
  threshold: number;
  colorTheme: "primary" | "amber";
}

function AtRiskList({ stats, threshold, colorTheme }: AtRiskListProps) {
  const [page, setPage] = useState(1);
  const itemsPerPage = 6;

  const allAtRisk = stats.perStudent
    .filter((s) => stats.totalSessions - parseInt(s.count) > threshold)
    .sort((a, b) => parseInt(a.count) - parseInt(b.count));

  const totalItems = allAtRisk.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const paginatedStudents = allAtRisk.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const isPrimary = colorTheme === "primary";
  const borderColor = isPrimary ? "border-red-200" : "border-amber-200";

  if (totalItems === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <CheckCircle size={32} className="mx-auto mb-2 text-emerald-400" />
        <p className="text-sm">Svi studenti su u normi</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {paginatedStudents.map((s) => {
          const absences = stats.totalSessions - parseInt(s.count);
          const pctVal = stats.totalSessions > 0 ? Math.round((parseInt(s.count) / stats.totalSessions) * 100) : 0;
          return (
            <div key={s.indexNumber} className={`flex items-center justify-between p-2 rounded-lg bg-red-50 border ${borderColor}`}>
              <div>
                <p className="text-xs font-medium text-gray-800">{s.firstName} {s.lastName}</p>
                <p className="text-[10px] text-gray-500">{s.smer}/{s.indexNumber}</p>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-red-600">{absences} izost.</span>
                <p className="text-[10px] text-gray-400">{pctVal}% prisustva</p>
              </div>
            </div>
          );
        })}
      </div>
      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          onChange={setPage}
          totalItems={totalItems}
          pageSize={itemsPerPage}
        />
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
    return {
      avgA: calcAvgAttendance(statsA),
      avgB: calcAvgAttendance(statsB),
      enrolledA: resolveEnrolled(statsA),
      enrolledB: resolveEnrolled(statsB),
      sessionsA: statsA.totalSessions,
      sessionsB: statsB.totalSessions,
      atRiskA: calcAtRiskCount(statsA, subjectA.absenceThreshold),
      atRiskB: calcAtRiskCount(statsB, subjectB.absenceThreshold),
      threshA: subjectA.absenceThreshold,
      threshB: subjectB.absenceThreshold,
    };
  }, [statsA, statsB, subjectA, subjectB]);

  const renderComparison = () => {
    if (!subjectA || !subjectB) return null;
    if (loading) {
      return (
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm text-center py-16">
          <div className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-400">Učitavanje podataka...</p>
        </div>
      );
    }
    if (!ready || !kpiData) return null;

    return (
      <div className="space-y-2.5">
        {/* Dvije kartice sa pregledom predmeta */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SubjectSummaryCard subject={subjectA} stats={statsA!} colorTheme="primary" />
          <SubjectSummaryCard subject={subjectB} stats={statsB!} colorTheme="amber" />
        </div>

        {/* Direktno poređenje i Trend grafikon - 2 kolone */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Trend grafikon - širina 1 kolona (uparen sa direktnim poređenjem) */}
          {statsA && statsB && statsA.perSession.length > 0 && statsB.perSession.length > 0 && (
            <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                  <Activity size={16} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Trend prisustva</h3>
                  <p className="text-xs text-gray-400">Procenat prisutnih po terminu</p>
                </div>
              </div>
              <TrendCompareChart
                statsA={statsA}
                statsB={statsB}
                nameA={subjectA.name}
                nameB={subjectB.name}
              />
            </div>
          )}
        </div>

        {/* Red 2: Direktno poređenje + Distribucija */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Direktno poređenje */}
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                <BarChart size={16} className="text-primary-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Direktno poređenje</h3>
                <p className="text-xs text-gray-400">Uporedni pregled ključnih pokazatelja</p>
              </div>
            </div>
            <div className="divide-y divide-primary-50">
              {/* ... isti sadržaj kao gore ... */}
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <div className="text-right font-medium text-gray-700 text-sm">Prosječno prisustvo</div>
                <div className="text-center text-xs text-gray-400">vs</div>
                <div className="text-left font-medium text-gray-700 text-sm">Prosječno prisustvo</div>
                <div className="text-right text-lg font-bold text-gray-900">{kpiData.avgA}%</div>
                <div></div>
                <div className="text-left text-lg font-bold text-gray-900">{kpiData.avgB}%</div>
                <div className="text-right text-xs text-emerald-600">{kpiData.avgA > kpiData.avgB ? "✓ Bolji" : kpiData.avgA < kpiData.avgB ? "" : "="}</div>
                <div></div>
                <div className="text-left text-xs text-emerald-600">{kpiData.avgB > kpiData.avgA ? "✓ Bolji" : kpiData.avgB < kpiData.avgA ? "" : "="}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <div className="text-right font-medium text-gray-700 text-sm">Upisanih studenata</div>
                <div className="text-center text-xs text-gray-400">vs</div>
                <div className="text-left font-medium text-gray-700 text-sm">Upisanih studenata</div>
                <div className="text-right text-lg font-bold text-gray-900">{kpiData.enrolledA}</div>
                <div></div>
                <div className="text-left text-lg font-bold text-gray-900">{kpiData.enrolledB}</div>
                <div className="text-right text-xs text-emerald-600">{kpiData.enrolledA > kpiData.enrolledB ? "✓ Više" : kpiData.enrolledA < kpiData.enrolledB ? "" : "="}</div>
                <div></div>
                <div className="text-left text-xs text-emerald-600">{kpiData.enrolledB > kpiData.enrolledA ? "✓ Više" : kpiData.enrolledB < kpiData.enrolledA ? "" : "="}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <div className="text-right font-medium text-gray-700 text-sm">Održanih termina</div>
                <div className="text-center text-xs text-gray-400">vs</div>
                <div className="text-left font-medium text-gray-700 text-sm">Održanih termina</div>
                <div className="text-right text-lg font-bold text-gray-900">{kpiData.sessionsA}</div>
                <div></div>
                <div className="text-left text-lg font-bold text-gray-900">{kpiData.sessionsB}</div>
                <div className="text-right text-xs text-emerald-600">{kpiData.sessionsA > kpiData.sessionsB ? "✓ Više" : kpiData.sessionsA < kpiData.sessionsB ? "" : "="}</div>
                <div></div>
                <div className="text-left text-xs text-emerald-600">{kpiData.sessionsB > kpiData.sessionsA ? "✓ Više" : kpiData.sessionsB < kpiData.sessionsA ? "" : "="}</div>
              </div>
              <div className="grid grid-cols-3 gap-3 py-2.5">
                <div className="text-right font-medium text-gray-700 text-sm">At-risk (prag {kpiData.threshA})</div>
                <div className="text-center text-xs text-gray-400">vs</div>
                <div className="text-left font-medium text-gray-700 text-sm">At-risk (prag {kpiData.threshB})</div>
                <div className="text-right text-lg font-bold text-red-600">{kpiData.atRiskA}</div>
                <div></div>
                <div className="text-left text-lg font-bold text-red-600">{kpiData.atRiskB}</div>
                <div className="text-right text-xs text-emerald-600">{kpiData.atRiskA < kpiData.atRiskB ? "✓ Manje" : kpiData.atRiskA > kpiData.atRiskB ? "" : "="}</div>
                <div></div>
                <div className="text-left text-xs text-emerald-600">{kpiData.atRiskB < kpiData.atRiskA ? "✓ Manje" : kpiData.atRiskB > kpiData.atRiskA ? "" : "="}</div>
              </div>
            </div>
          </div>

          {/* Distribucija prisustva */}
          {matrixA && matrixB && (
            <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                  <BarChart size={16} className="text-primary-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">Distribucija prisustva</h3>
                  <p className="text-xs text-gray-400">Broj studenata po procentu prisustva (grupisano po 20%)</p>
                </div>
              </div>
              <DistCompareChart
                matrixA={matrixA}
                matrixB={matrixB}
                nameA={subjectA.name}
                nameB={subjectB.name}
              />
            </div>
          )}
        </div>

        {/* Red 3: Trend prisustva (puna širina) */}
        {statsA && statsB && statsA.perSession.length > 0 && statsB.perSession.length > 0 && (
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary-50">
                <Activity size={16} className="text-primary-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Trend prisustva po terminu</h3>
                <p className="text-xs text-gray-400">Procenat prisutnih studenata po terminu za oba predmeta</p>
              </div>
            </div>
            <TrendCompareChart
              statsA={statsA}
              statsB={statsB}
              nameA={subjectA.name}
              nameB={subjectB.name}
            />
          </div>
        )}

        {/* At-risk studenti - 2 kolone */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-md bg-red-100 flex items-center justify-center">
                <Alert size={18} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">{subjectA.name}</h3>
                <p className="text-xs text-gray-400">Studenti sa prekoračenjem praga izostanaka</p>
              </div>
            </div>
            <AtRiskList stats={statsA!} threshold={kpiData.threshA} colorTheme="primary" />
          </div>
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-md bg-amber-100 flex items-center justify-center">
                <Alert size={18} className="text-amber-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">{subjectB.name}</h3>
                <p className="text-xs text-gray-400">Studenti sa prekoračenjem praga izostanaka</p>
              </div>
            </div>
            <AtRiskList stats={statsB!} threshold={kpiData.threshB} colorTheme="amber" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <Layout wide>
      <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
        <PageHeader
          icon={<Compare size={18} className="text-primary-600 mt-1" />}
          title="Komparacija predmeta"
          subtitle="Poređenje analitike prisustva između dva predmeta"
        />

        {/* Selektori predmeta */}
        <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5">
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary-50">
              <Compare size={18} className="text-primary-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Odaberite predmete</h3>
              <p className="text-xs text-primary-600 mt-0.5">Izaberite dva predmeta za detaljno poređenje</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-5 items-end">
            <SubjectPicker
              label="Predmet A"
              value={subjectA?.id ?? null}
              onChange={(_, s) => setSubjectA(s)}
              subjects={subjects}
              exclude={subjectB?.id}
              colorClass="text-primary-700"
            />
            <div className="flex items-center justify-center pb-2">
              <div className="w-8 h-8 rounded-full bg-primary-50 flex items-center justify-center">
                <Compare size={14} className="text-primary-500" />
              </div>
            </div>
            <SubjectPicker
              label="Predmet B"
              value={subjectB?.id ?? null}
              onChange={(_, s) => setSubjectB(s)}
              subjects={subjects}
              exclude={subjectA?.id}
              colorClass="text-amber-600"
            />
          </div>
        </div>

        {/* Zaključak poređenja - odmah ispod selektora */}
        {subjectA && subjectB && ready && kpiData && (
          <div className="rounded-xl border border-primary-100 bg-white shadow-sm p-4">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary-100 shrink-0">
                <Info size={16} className="text-primary-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-800 mb-1">Zaključak poređenja</p>
                <p className="text-sm text-gray-700 leading-relaxed">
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
        )}

        {/* Empty state ili rezultati */}
        {(!subjectA || !subjectB) && (
          <div className="rounded-xl border border-primary-50 bg-white shadow-sm">
            <EmptyState icon={<Compare size={40} className="text-primary-300" />} message="Odaberite oba predmeta da biste videli poređenje" />
          </div>
        )}

        {renderComparison()}
      </div>
    </Layout>
  );
}