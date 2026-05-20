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
import { useNamespace } from "../../../../i18n/useNamespace";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type Tab = "overview" | "students";
type LowestSession = { sessionNumber: number; sessionType?: string; count: number; pct: number };
type AtRiskStudent = SubjectReport["studentsAtRisk"][number] & {
  attended: number; totalSessions: number; attendancePct: number; remainingAllowed: number;
};

// ── TrendChart ───────────────────────────────────────────────────────────────

function TrendChart({ report, trendDatasetLabel }: { report: SubjectReport; trendDatasetLabel: string }) {
  if (report.sessionAttendance.length === 0) {
    return <p className="text-xs text-gray-400 text-center py-4" />;
  }
  const data = {
    labels: report.sessionAttendance.map((s) => `T${s.sessionNumber}`),
    datasets: [{
      label: trendDatasetLabel,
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

// ── OverviewTab ──────────────────────────────────────────────────────────────

function OverviewTab({
  report, filteredSessions, lowestFiltered, derivedAvgPct, nearLimit, thresholdExceeded, activeSessionType,
}: {
  report: SubjectReport;
  filteredSessions: SubjectReport["sessionAttendance"];
  lowestFiltered: LowestSession[];
  derivedAvgPct: number;
  nearLimit: number;
  thresholdExceeded: number;
  activeSessionType: SessionType | null;
}) {
  const { t } = useNamespace("analytics");

  const kpis = [
    { label: t("reportCard.kpiAvg"), value: `${derivedAvgPct}%`, color: derivedAvgPct >= 50 ? "text-emerald-600" : "text-amber-600" },
    { label: t("reportCard.kpiEdge"), value: nearLimit, color: nearLimit > 0 ? "text-amber-600" : "text-gray-400" },
    { label: t("reportCard.kpiExceeded"), value: thresholdExceeded, color: thresholdExceeded > 0 ? "text-red-500" : "text-gray-400" },
    { label: t("reportCard.kpiTotal"), value: report.enrolledCount, color: "text-primary-700" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="rounded-xl p-5 shadow-sm border transition-colors text-center">
            <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
            <p className="text-xs text-gray-400 mt-0.5 leading-tight">{kpi.label}</p>
          </div>
        ))}
      </div>

      {filteredSessions.length > 0 ? (
        <div>
          <SectionTitle>{t("reportCard.trendTitle")}</SectionTitle>
          <p className="text-xs text-primary-600 mb-4">{t("reportCard.trendDesc")}</p>
          <TrendChart report={report} trendDatasetLabel={t("reportCard.trendDataset")} />
        </div>
      ) : (
        <EmptyState icon={<Info size={28} className="text-gray-500" />} message={t("reportCard.noData")} />
      )}

      {lowestFiltered.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2">{t("reportCard.lowestSessions")}</p>
          <div className="flex flex-wrap gap-2">
            {lowestFiltered.map((s) => (
              <div key={s.sessionNumber + (s.sessionType ?? "")} className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                <span className="text-xs font-bold text-red-600">{t("reportCard.sessionLabel", { number: s.sessionNumber })}</span>
                {!activeSessionType && s.sessionType && (
                  <span className="text-xs text-red-300">{s.sessionType}</span>
                )}
                <span className="text-xs text-red-400">{t("reportCard.sessionCount", { count: s.count, total: report.enrolledCount, pct: s.pct })}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── AtRiskTab ────────────────────────────────────────────────────────────────

function AtRiskTab({ scopedAtRisk, activeSessionType }: {
  scopedAtRisk: AtRiskStudent[];
  activeSessionType: SessionType | null;
}) {
  const { t } = useNamespace("analytics");

  if (scopedAtRisk.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-primary-700 bg-primary-100 rounded-xl px-4 py-3">
        <Check size={16} />
        {activeSessionType
          ? t("reportCard.allOkType", { type: activeSessionType })
          : t("reportCard.allOkAll")}
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
        {t("reportCard.atRiskTitle")}
        {activeSessionType && (
          <span className="ml-1 font-normal normal-case text-gray-400">
            {t("reportCard.scopedNote", { type: activeSessionType })}
          </span>
        )}
      </p>
      <div className="rounded-xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("reportCard.colStudent")}</th>
              <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("reportCard.colAttendance")}</th>
              <th className="text-center px-3 py-2.5 text-xs font-semibold text-gray-400 uppercase tracking-wider">{t("reportCard.colStatus")}</th>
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
                        <Info size={10} />{t("reportCard.exceeded")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                        <Alert size={10} />{t("reportCard.remaining", { count: remaining })}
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
  );
}

// ── SubjectReportCard ────────────────────────────────────────────────────────

export function SubjectReportCard({ report, expanded, onToggle, activeSessionType }: {
  report: SubjectReport;
  expanded: boolean;
  onToggle: () => void;
  activeSessionType: SessionType | null;
}) {
  const { t } = useNamespace("analytics");
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const { theme } = useTheme();

  const filteredSessions = report.sessionAttendance;
  const filteredSessionCount = filteredSessions.length;

  const derivedAvgPct = useMemo(() => {
    if (!activeSessionType || filteredSessionCount === 0) return report.avgAttendancePct;
    const total = filteredSessions.reduce((sum, s) => sum + s.pct, 0);
    return Math.round(total / filteredSessionCount);
  }, [activeSessionType, filteredSessions, filteredSessionCount, report.avgAttendancePct]);

  const scopedAtRisk = useMemo((): AtRiskStudent[] => {
    if (!activeSessionType) return report.studentsAtRisk as AtRiskStudent[];
    return report.studentsAtRisk.map((s) => {
      const ratio = report.totalSessions > 0 ? filteredSessionCount / report.totalSessions : 1;
      const scopedAttended = Math.round(s.attended * ratio);
      const scopedAbsences = filteredSessionCount - scopedAttended;
      const remainingAllowed = report.absenceThreshold - scopedAbsences;
      const attendancePct = filteredSessionCount > 0
        ? Math.round((scopedAttended / filteredSessionCount) * 100)
        : 0;
      return { ...s, attended: scopedAttended, totalSessions: filteredSessionCount, attendancePct, remainingAllowed };
    }).filter((s) => s.remainingAllowed <= 2);
  }, [activeSessionType, report.studentsAtRisk, report.totalSessions, report.absenceThreshold, filteredSessionCount]);

  const lowestFiltered = useMemo((): LowestSession[] => {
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
    ? t("reportCard.sessionCountFiltered", { filtered: filteredSessionCount, total: report.totalSessions })
    : t("reportCard.sessionCountAll", { total: report.totalSessions });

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
            <p className="text-sm font-semibold text-gray-900 truncate">{report.subjectName} {report.academicYear}</p>
            <p className="text-xs text-gray-400">{t("reportCard.enrolledCount", { count: report.enrolledCount })} · {sessionCountLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-3 text-center">
            <div>
              <p className={`text-base font-bold ${derivedAvgPct >= 50 ? "text-emerald-600" : "text-amber-600"}`}>
                {derivedAvgPct}%
              </p>
              <p className="text-xs text-gray-400">{t("reportCard.avg")}</p>
            </div>
            {atRiskCount > 0 && (
              <div>
                <p className="text-base font-bold text-red-500">{atRiskCount}</p>
                <p className="text-xs text-gray-400">{t("reportCard.edge")}</p>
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
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${activeTab === "overview" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
            >
              <Eye size={14} />
              {t("reportCard.tabOverview")}
            </button>
            <button
              onClick={() => setActiveTab("students")}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${activeTab === "students" ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
            >
              <Users size={14} />
              {t("reportCard.tabAtRisk")}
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
                {t("reportCard.filterBanner", { type: activeSessionType, count: filteredSessionCount })}
              </span>
            </div>
          )}

          {activeTab === "overview" && (
            <OverviewTab
              report={report}
              filteredSessions={filteredSessions}
              lowestFiltered={lowestFiltered}
              derivedAvgPct={derivedAvgPct}
              nearLimit={nearLimit}
              thresholdExceeded={thresholdExceeded}
              activeSessionType={activeSessionType}
            />
          )}

          {activeTab === "students" && (
            <AtRiskTab scopedAtRisk={scopedAtRisk} activeSessionType={activeSessionType} />
          )}
        </div>
      )}
    </div>
  );
}
