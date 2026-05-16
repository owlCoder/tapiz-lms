// Card summarising attendance and at-risk student stats for one subject.
import { useState, useMemo } from "react";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  Title, Tooltip, Legend,
} from "chart.js";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { SubjectReport } from "../../../../shared/models/SubjectReport";
import { ChevronDown, Info, Alert, Check, Eye, Users } from "../../../../shared/components/icons";
import { getPrimaryColor } from "../../../../utils/attendance";
import { SectionTitle } from "../../../../shared/components/shared/SectionTitle";
import { SessionType } from "../../../../constants/SessionTypes";
import { EmptyState } from "../../../../shared/components/shared/EmptyState";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type Tab = "overview" | "students";

function TrendMini({ report }: { report: SubjectReport }) {
  if (report.sessionAttendance.length === 0) {
    return <p className="text-xs text-gray-400 text-center py-4">Nema termina u ovom periodu.</p>;
  }
  const data = {
    labels: report.sessionAttendance.map((s) => `T${s.sessionNumber}`),
    datasets: [{
      label: "Odziv (%)",
      data: report.sessionAttendance.map((s) => s.pct),
      backgroundColor: report.sessionAttendance.map((s) =>
        s.pct >= 50 ? getPrimaryColor(600) + "90" : "rgba(245,158,11,0.7)"
      ),
      borderRadius: 4,
      borderSkipped: false as const,
    }],
  };
  return (
    <div className="h-32 md:h-96">
      <Bar data={data} options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: (v) => `${v}%`, font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" }, grid: { color: "rgba(148, 163, 184, 0.25)" } },
          x: { ticks: { font: { size: 10 }, color: "rgba(148, 163, 184, 0.90)" }, grid: { display: false } },
        },
      }} />
    </div>
  );
}

export function SubjectReportCard({ report, expanded, onToggle, activeSessionType }: {
  report: SubjectReport;
  expanded: boolean;
  onToggle: () => void;
  activeSessionType: SessionType | null;
}) {
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const { theme } = useTheme();

  // When a session type filter is active, re-derive KPIs from the filtered
  // sessionAttendance (already pre-filtered by ReportsTab before being passed in).
  // studentsAtRisk from the backend are always full-subject totals, so we
  // recalculate them scoped to the filtered session count.
  const filteredSessions = report.sessionAttendance; // already filtered by parent
  const filteredSessionCount = filteredSessions.length;

  const derivedAvgPct = useMemo(() => {
    if (!activeSessionType || filteredSessionCount === 0) return report.avgAttendancePct;
    const total = filteredSessions.reduce((sum, s) => sum + s.pct, 0);
    return Math.round(total / filteredSessionCount);
  }, [activeSessionType, filteredSessions, filteredSessionCount, report.avgAttendancePct]);

  // Re-scope at-risk students against filtered session count
  const scopedAtRisk = useMemo(() => {
    if (!activeSessionType) return report.studentsAtRisk;
    // attended per student in filtered sessions is not available in the report DTO,
    // so we recalculate remainingAllowed based on the filtered session count ratio.
    return report.studentsAtRisk.map((s) => {
      const ratio = report.totalSessions > 0 ? filteredSessionCount / report.totalSessions : 1;
      const scopedAttended = Math.round(s.attended * ratio);
      const scopedAbsences = filteredSessionCount - scopedAttended;
      const remainingAllowed = report.absenceThreshold - scopedAbsences;
      const attendancePct = filteredSessionCount > 0
        ? Math.round((scopedAttended / filteredSessionCount) * 100)
        : 0;
      return {
        ...s,
        attended: scopedAttended,
        totalSessions: filteredSessionCount,
        attendancePct,
        remainingAllowed,
      };
    }).filter((s) => s.remainingAllowed <= 2);
  }, [activeSessionType, report.studentsAtRisk, report.totalSessions, report.absenceThreshold, filteredSessionCount]);

  const lowestFiltered = useMemo(() => {
    if (!activeSessionType) return report.lowestSessions;
    return [...filteredSessions]
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 3)
      .map(({ sessionNumber, sessionType, count, pct }) => ({ sessionNumber, sessionType, count, pct }));
  }, [activeSessionType, filteredSessions, report.lowestSessions]);

  const atRiskCount = scopedAtRisk.length;
  const thresholdExceeded = scopedAtRisk.filter((s) => s.remainingAllowed < 0).length;
  const nearLimit = atRiskCount - thresholdExceeded;

  const sessionCountLabel = activeSessionType
    ? `${filteredSessionCount} od ${report.totalSessions} termina`
    : `${report.totalSessions} termina`;

  return (
    <div className="card overflow-hidden" style={{ animation: "var(--animate-fade-in-up)" }}>
      <button onClick={onToggle} className="w-full flex items-center justify-between text-left gap-4 group">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-primary-800/90 rounded-xl flex items-center justify-center shrink-0">
            <span className={`text-xs font-bold ${theme === "dark" ? "text-primary-700" : "text-white"}`}>
              {report.subjectCode}
            </span>
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">{report.subjectName}</p>
            <p className="text-xs text-gray-400">{report.enrolledCount} studenata · {sessionCountLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-3 text-center">
            <div>
              <p className={`text-base font-bold ${derivedAvgPct >= 50 ? "text-emerald-600" : "text-amber-600"}`}>
                {derivedAvgPct}%
              </p>
              <p className="text-xs text-gray-400">prosek</p>
            </div>
            {atRiskCount > 0 && (
              <div>
                <p className="text-base font-bold text-red-500">{atRiskCount}</p>
                <p className="text-xs text-gray-400">na ivici</p>
              </div>
            )}
          </div>
          <ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
        </div>
      </button>

      {expanded && (
        <div className="mt-5 space-y-5 border-t border-gray-100 pt-5">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${activeTab === "overview" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
            >
              <Eye size={14} />
              Pregled
            </button>
            <button
              onClick={() => setActiveTab("students")}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${activeTab === "students" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
            >
              <Users size={14} />
              Rizicni studenti
              {atRiskCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full text-xs font-bold leading-none">
                  {atRiskCount}
                </span>
              )}
            </button>
          </div>

          {activeSessionType && (
            <div className="flex items-center gap-2 px-3 py-2 bg-primary-50 border border-primary-100 rounded-xl">
              <span className="text-xs text-primary-600 font-medium">
                Prikazano za: <span className="font-semibold">{activeSessionType}</span>
                {" "}· {filteredSessionCount} {filteredSessionCount === 1 ? "termin" : "termina"}
              </span>
            </div>
          )}

          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Prosecno prisustvo", value: `${derivedAvgPct}%`, color: derivedAvgPct >= 50 ? "text-emerald-600" : "text-amber-600" },
                  { label: "Na ivici praga", value: nearLimit, color: nearLimit > 0 ? "text-amber-600" : "text-gray-400" },
                  { label: "Prekoracili prag", value: thresholdExceeded, color: thresholdExceeded > 0 ? "text-red-500" : "text-gray-400" },
                  { label: "Ukupno upisanih", value: report.enrolledCount, color: "text-primary-700" },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl p-5 shadow-sm border transition-colors text-center">
                    <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
                    <p className="text-xs text-gray-400 mt-0.5 leading-tight">{kpi.label}</p>
                  </div>
                ))}
              </div>

              {filteredSessions.length > 0 ? (
                <div>
                  <SectionTitle>Trend odziva po terminu</SectionTitle>
                  <p className="text-xs text-primary-600 mb-4">Preko = 50% odziva - zelena oznaka, ispod 50% žuta oznaka</p>
                  <TrendMini report={report} />
                </div>
              )
                :
                <>
                  <EmptyState icon={<Info size={24} className="text-primary-700" />} message="Nema podataka za odabrani  predmet" />
                </>
              }

              {lowestFiltered.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2">Termini sa najnižim odzivom</p>
                  <div className="flex flex-wrap gap-2">
                    {lowestFiltered.map((s) => (
                      <div key={s.sessionNumber + (s.sessionType ?? "")} className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                        <span className="text-xs font-bold text-red-600">T{s.sessionNumber}</span>
                        {!activeSessionType && s.sessionType && (
                          <span className="text-xs text-red-300">{s.sessionType}</span>
                        )}
                        <span className="text-xs text-red-400">{s.count} od {report.enrolledCount} ({s.pct}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "students" && (
            <>
              {scopedAtRisk.length > 0 ? (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Studenti na ivici praga ili prekoracili
                    {activeSessionType && <span className="ml-1 font-normal normal-case text-gray-400">— skopovano na „{activeSessionType}"</span>}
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
                      <tbody className="divide-y divide-primary-50">
                        {scopedAtRisk.map((s) => {
                          const exceeded = s.remainingAllowed < 0;
                          const remaining = Math.max(0, s.remainingAllowed);
                          return (
                            <tr key={s.studentId} className="hover:bg-gray-50/70">
                              <td className="px-4 py-2.5">
                                <p className="font-medium text-gray-900 text-sm">{s.lastName} {s.firstName}</p>
                                <p className="text-xs text-gray-400 font-mono">{s.smer} {s.indexNumber}/{s.enrollmentYear}</p>
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <span className="text-sm font-semibold text-gray-700">{s.attended}/{s.totalSessions}</span>
                                <p className="text-xs text-gray-400">{s.attendancePct}%</p>
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                {exceeded ? (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 bg-red-50 px-2.5 py-1 rounded-full">
                                    <Info size={10} />Prekoracio
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                                    <Alert size={10} />Još {remaining} dozvoljeno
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
              ) : (
                <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 rounded-xl px-4 py-3">
                  <Check size={16} />
                  {activeSessionType
                    ? `Niko nije na ivici praga za „${activeSessionType}".`
                    : "Svi studenti su na pozitivnom putu — niko nije na ivici praga."}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
