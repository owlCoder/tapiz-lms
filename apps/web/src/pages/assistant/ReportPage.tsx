import { useState, useCallback } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend,
} from "chart.js";
import Layout from "../../components/Layout";
import { PageHeader } from "../../components/shared/PageHeader";
import { Spinner } from "../../components/ui/Spinner";
import { reportService, SubjectReport } from "../../services/reportService";
import { Button } from "../../components/ui/Button";
import * as Icon from "../../components/icons";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type Period = "weekly" | "monthly";

// ─── Trend mini-chart ────────────────────────────────────────────────────────
function TrendMini({ report }: { report: SubjectReport }) {
  if (report.sessionAttendance.length === 0) {
    return <p className="text-xs text-gray-400 text-center py-4">Nema termina u ovom periodu.</p>;
  }
  const data = {
    labels: report.sessionAttendance.map((s) => `T${s.sessionNumber}`),
    datasets: [{
      label: "Odaziv (%)",
      data: report.sessionAttendance.map((s) => s.pct),
      backgroundColor: report.sessionAttendance.map((s) =>
        s.pct >= (100 - report.absenceThreshold) ? "rgba(22,163,74,0.7)" : "rgba(245,158,11,0.7)"
      ),
      borderRadius: 4,
      borderSkipped: false,
    }],
  };
  return (
    <Bar data={data} options={{
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%`, font: { size: 10 } }, grid: { color: "#f3f4f6" } },
        x: { ticks: { font: { size: 10 } }, grid: { display: false } },
      },
    }} />
  );
}

// ─── Subject report card ─────────────────────────────────────────────────────
function SubjectReportCard({ report, expanded, onToggle }: {
  report: SubjectReport;
  expanded: boolean;
  onToggle: () => void;
}) {
  const attendanceRequired = 100 - report.absenceThreshold;
  const atRiskCount = report.studentsAtRisk.length;
  const thresholdExceeded = report.studentsAtRisk.filter((s) => s.remainingAllowed < 0).length;
  const nearLimit = atRiskCount - thresholdExceeded;

  return (
    <div className="card overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
      {/* Card header */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between text-left gap-4 group"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 bg-primary-50 rounded-xl flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-primary-700">{report.subjectCode}</span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{report.subjectName}</p>
            <p className="text-xs text-gray-400">{report.enrolledCount} studenata · {report.totalSessions} termina</p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* KPIs inline */}
          <div className="hidden sm:flex items-center gap-3 text-center">
            <div>
              <p className={`text-base font-bold ${
                report.avgAttendancePct >= attendanceRequired ? "text-emerald-600" : "text-amber-600"
              }`}>{report.avgAttendancePct}%</p>
              <p className="text-xs text-gray-400">prosek</p>
            </div>
            {atRiskCount > 0 && (
              <div>
                <p className="text-base font-bold text-red-500">{atRiskCount}</p>
                <p className="text-xs text-gray-400">na ivici</p>
              </div>
            )}
          </div>

          {/* Chevron */}
          <Icon.ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {/* Expanded body */}
      {expanded && (
        <div className="mt-5 space-y-5 border-t border-gray-100 pt-5">
          {/* Top KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Prosečno prisustvo", value: `${report.avgAttendancePct}%`, color: report.avgAttendancePct >= attendanceRequired ? "text-emerald-600" : "text-amber-600" },
              { label: "Na ivici praga", value: nearLimit, color: nearLimit > 0 ? "text-amber-600" : "text-gray-400" },
              { label: "Prekoračili prag", value: thresholdExceeded, color: thresholdExceeded > 0 ? "text-red-500" : "text-gray-400" },
              { label: "Ukupno upisanih", value: report.enrolledCount, color: "text-primary-700" },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-gray-50 rounded-xl p-3 text-center">
                <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
                <p className="text-xs text-gray-400 mt-0.5 leading-tight">{kpi.label}</p>
              </div>
            ))}
          </div>

          {/* Trend chart */}
          {report.sessionAttendance.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Trend odaziva po terminu
                <span className="ml-2 font-normal normal-case text-gray-400">
                  zeleno ≥ {attendanceRequired}% · žuto ispod praga
                </span>
              </p>
              <TrendMini report={report} />
            </div>
          )}

          {/* Lowest sessions */}
          {report.lowestSessions.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Termini sa najnižim odazivom
              </p>
              <div className="flex flex-wrap gap-2">
                {report.lowestSessions.map((s) => (
                  <div key={s.sessionNumber} className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                    <span className="text-xs font-bold text-red-600">T{s.sessionNumber}</span>
                    <span className="text-xs text-red-400">{s.count} od {report.enrolledCount} ({s.pct}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Students at risk */}
          {report.studentsAtRisk.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                Studenti na ivici praga ili prekoračili
              </p>
              <div className="rounded-xl border border-gray-100 overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Student</th>
                      <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Prisustvo</th>
                      <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {report.studentsAtRisk.map((s) => {
                      const exceeded = s.remainingAllowed < 0;
                      const remaining = Math.max(0, s.remainingAllowed);
                      return (
                        <tr key={s.studentId} className="hover:bg-gray-50/70">
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-gray-900 text-sm">{s.lastName} {s.firstName}</p>
                            <p className="text-xs text-gray-400 font-mono">{s.indexNumber}</p>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className="text-sm font-semibold text-gray-700">{s.attended}/{s.totalSessions}</span>
                            <p className="text-xs text-gray-400">{s.attendancePct}%</p>
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            {exceeded ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">
                                <Icon.Info size={10} />
                                Prekoračio
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                                <Icon.Alert size={10} />
                                Još {remaining} dozvoljeno
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {report.studentsAtRisk.length === 0 && (
            <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 rounded-xl px-4 py-3">
              <Icon.Check size={16} />
              Svi studenti su na pozitivnom putu — niko nije na ivici praga.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main page ───────────────────────────────────────────────────────────────
export default function ReportPage() {
  const [period, setPeriod]             = useState<Period>("weekly");
  const [reports, setReports]           = useState<SubjectReport[]>([]);
  const [loading, setLoading]           = useState(false);
  const [loaded, setLoaded]             = useState(false);
  const [expandedIds, setExpandedIds]   = useState<Set<number>>(new Set());

  const load = useCallback(async (p: Period) => {
    setLoading(true);
    setLoaded(false);
    setReports([]);
    setExpandedIds(new Set());
    try {
      const res = p === "weekly"
        ? await reportService.getWeekly()
        : await reportService.getMonthly();
      setReports(res.data.reports);
      // Auto-expand all subjects that have students at risk
      const riskIds = new Set(res.data.reports.filter((r) => r.studentsAtRisk.length > 0).map((r) => r.subjectId));
      setExpandedIds(riskIds.size > 0 ? riskIds : new Set(res.data.reports.slice(0, 1).map((r) => r.subjectId)));
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    load(p);
  };

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const totalAtRisk = reports.reduce((s, r) => s + r.studentsAtRisk.length, 0);

  const formatPeriodLabel = () => {
    if (reports.length === 0) return "";
    const start = new Date(reports[0].periodStart);
    const end = new Date(reports[0].periodEnd);
    return `${start.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit" })} – ${end.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
  };

  return (
    <Layout>
      <div className="space-y-5">
        <PageHeader
          title="Izveštaji"
          subtitle={loaded ? `${reports.length} predmeta · ${formatPeriodLabel()}` : "Generišite izveštaj na zahtev"}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                {(["weekly", "monthly"] as Period[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => handlePeriodChange(p)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      period === p ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {p === "weekly" ? "Nedeljni" : "Mesečni"}
                  </button>
                ))}
              </div>
              <Button
                variant="primary"
                onClick={() => load(period)}
                loading={loading}
                icon={<Icon.Repeat size={14} />}
              >
                {loading ? "Učitavanje..." : "Generiši izveštaj"}
              </Button>
            </div>
          }
        />

        {/* Pre-load state */}
        {!loaded && !loading && (
          <div className="card text-center py-16 text-gray-400">
            <Icon.FileText size={44} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">Kliknite "Generiši izveštaj" da vidite analizu</p>
            <p className="text-sm mt-1">Nedeljni — poslednjih 7 dana · Mesečni — poslednjih 30 dana</p>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="card text-center py-16">
            <Spinner className="mx-auto mb-3" />
            <p className="text-sm text-gray-400">Generisanje izveštaja...</p>
          </div>
        )}

        {/* Results */}
        {loaded && !loading && (
          <>
            {/* Summary banner */}
            {totalAtRisk > 0 && (
              <div
                className="flex items-start gap-3 px-4 py-3.5 bg-amber-50 border border-amber-200 rounded-2xl"
                style={{ animation: "var(--animate-scale-in)" }}
              >
                <Icon.Alert size={18} className="shrink-0 mt-0.5 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    {totalAtRisk} {totalAtRisk === 1 ? "student je" : "studenata je"} na ivici praga ili prekoračilo dozvoljeni broj izostanaka
                  </p>
                  <p className="text-xs text-amber-600 mt-0.5">
                    Predmeti sa ugroženim studentima su automatski otvoreni ispod.
                  </p>
                </div>
              </div>
            )}

            {reports.length === 0 ? (
              <div className="card text-center py-12 text-gray-400">
                <p>Nemate predmeta za ovaj period.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Expand/collapse all */}
                <div className="flex justify-end">
                  <button
                    onClick={() => setExpandedIds(
                      expandedIds.size === reports.length
                        ? new Set()
                        : new Set(reports.map((r) => r.subjectId))
                    )}
                    className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors"
                  >
                    {expandedIds.size === reports.length ? "Skupi sve" : "Proširi sve"}
                  </button>
                </div>

                {reports.map((r) => (
                  <SubjectReportCard
                    key={r.subjectId}
                    report={r}
                    expanded={expandedIds.has(r.subjectId)}
                    onToggle={() => toggleExpand(r.subjectId)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
