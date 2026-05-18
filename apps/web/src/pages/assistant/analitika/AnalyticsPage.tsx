// Assistant analytics page — attendance charts and student details table.
import { useState, useMemo, useEffect } from "react";
import { PlanGate } from "../../../features/plan/PlanGate";
import { resolveTotalStudents } from "../../../utils/math";
import Layout from "../../../shared/components/layout/UILayout";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { usePdfActions } from "../../../features/analytics/hooks/usePdfActions";
import { Button } from "../../../shared/components/ui/forms/Button";
import { Subject } from "../../../shared/models/Subject";
import { useAttendanceStats, useAttendanceMatrix } from "../../../features/attendance/hooks/useAttendanceQueries";
import { useSessions } from "../../../features/attendance/hooks/useSessionQueries";
import { BarChart, Download, Eye, Table, Printer, Info, Trophy } from "../../../shared/components/icons";
import { AnalyticsKpiRow } from "../../../features/analytics/components/AnalyticsKpiRow";
import { AnalyticsOverviewTab } from "../../../features/analytics/components/AnalyticsOverviewTab";
import { PerformerTable } from "../../../features/analytics/components/tables/PerformerTable";
import { StudentStatsTable } from "../../../features/analytics/components/tables/StudentStatsTable";
import type { AnalyticsTab } from "../../../features/analytics/types/analyticsTypes";
import type { SessionType } from "../../../constants/SessionTypes";
import { TypeFilterBar } from "../../../features/attendance/components/sessions/TypeFilterBar";
import type { AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { SkeletonAnalyticsPage } from "../../../shared/components/ui/skeleton/AnalyticsSkeleton";
import { SkeletonTable } from "../../../shared/components/ui/skeleton/TableSkeletons";

const INNER_TABS = [
  { key: "overview" as AnalyticsTab, label: "Pregled", icon: Eye },
  { key: "rang" as AnalyticsTab, label: "Rang lista", icon: Trophy },
  { key: "detalji" as AnalyticsTab, label: "Tabela", icon: Table },
];

export default function AnalyticsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const { exporting, printing, handleExportPdf, handlePrintPdf } = usePdfActions();

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSessionTypeFilter(null); }, [subjectId]);

  const { data: statsRaw, isLoading: loadingStats } = useAttendanceStats(subjectId);
  const { data: matrixRaw, isLoading: loadingMatrix } = useAttendanceMatrix(subjectId);
  const { data: sessions = [] } = useSessions(subjectId);
  const loading = loadingStats || loadingMatrix;

  const [stableEnrolledCount, setStableEnrolledCount] = useState<number | null>(null);
  if (matrixRaw && matrixRaw.enrolledCount !== stableEnrolledCount) {
    setStableEnrolledCount(matrixRaw.enrolledCount);
  }

  const availableSessionTypes = useMemo(
    () => new Set(sessions.map((s) => s.sessionType as SessionType)),
    [sessions],
  );

  const { filteredStats, filteredMatrix } = useMemo(() => {
    if (!statsRaw || !matrixRaw || !subjectId) return { filteredStats: null, filteredMatrix: null };
    if (!sessionTypeFilter) return { filteredStats: statsRaw, filteredMatrix: matrixRaw };

    const typedSessions = sessions.filter((s) => s.sessionType === sessionTypeFilter);
    const typedSessionIds = new Set(typedSessions.map((s) => s.id));
    const typedSessionNums = new Set(typedSessions.map((s) => s.sessionNumber));
    if (typedSessionNums.size === 0) return { filteredStats: null, filteredMatrix: null };

    const sessionNumToCount = new Map<number, number>();
    for (const typedSession of typedSessions) {
      const sid = typedSession.id;
      let count = 0;
      for (const row of matrixRaw.rows) {
        if (row.sessions[sid]) count++;
      }
      sessionNumToCount.set(
        typedSession.sessionNumber,
        (sessionNumToCount.get(typedSession.sessionNumber) ?? 0) + count,
      );
    }

    const seen = new Set<number>();
    const filteredPerSession = Array.from(sessionNumToCount.entries())
      .sort(([a], [b]) => a - b)
      .map(([sessionNumber, count]) => ({ sessionNumber: String(sessionNumber), count: String(count) }))
      .filter(({ sessionNumber }) => {
        const num = Number(sessionNumber);
        if (!seen.has(num)) { seen.add(num); return true; }
        return false;
      });

    const indexToCount = new Map<string, number>();
    for (const row of matrixRaw.rows) {
      let count = 0;
      for (const sid of typedSessionIds) { if (row.sessions[sid]) count++; }
      indexToCount.set(row.indexNumber, count);
    }

    const filteredPerStudent = statsRaw.perStudent.map((s) => ({
      ...s,
      count: String(indexToCount.get(s.indexNumber) ?? 0),
    }));

    const totalSessions = filteredPerSession.length;
    const totalAttendances = filteredPerStudent.reduce((a, s) => a + parseInt(s.count), 0);
    const totalStudents = resolveTotalStudents(statsRaw.totalStudents);

    const filteredStatsResult = {
      ...statsRaw,
      totalStudents,
      totalSessions,
      totalAttendances,
      perSession: filteredPerSession,
      perStudent: filteredPerStudent,
    };

    const filteredMatrixResult: AttendanceMatrix = {
      ...matrixRaw,
      totalSessions,
      rows: matrixRaw.rows.map((row) => ({
        ...row,
        totalCount: indexToCount.get(row.indexNumber) ?? 0,
      })),
    };

    return { filteredStats: filteredStatsResult, filteredMatrix: filteredMatrixResult };
  }, [statsRaw, matrixRaw, sessions, sessionTypeFilter, subjectId]);

  const stats = filteredStats;
  const matrix = filteredMatrix;
  const absenceThreshold = selectedSubject?.absenceThreshold ?? 5;

  return (
    <Layout wide>
      <PlanGate feature="analytics">
      <div className="space-y-5">

        <PageHeader
          icon={<BarChart size={18} className="text-primary-600 mt-1" />}
          title="Analitika prisustva"
          subtitle="Detaljna analiza prisustva i statistike studenata po predmetu"
          action={
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <SubjectSelector
                value={subjectId}
                onChange={setSubjectId}
                onSubjectChange={setSelectedSubject}
                role="assistant"
                className="sm:w-90"
              />
              {statsRaw && selectedSubject && (
                <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-2">
                  <Button variant="secondary" onClick={() => handleExportPdf(statsRaw, matrixRaw ?? null, selectedSubject)} loading={exporting} icon={<Download size={14} />} className="whitespace-nowrap">
                    {exporting ? "Generisanje..." : "Izvoz u PDF"}
                  </Button>
                  <Button variant="secondary" onClick={() => handlePrintPdf(statsRaw, matrixRaw ?? null, selectedSubject)} loading={printing} icon={<Printer size={14} />} className="whitespace-nowrap">
                    {printing ? "Priprema..." : "Štampanje"}
                  </Button>
                </div>
              )}
            </div>
          }
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700 dark:bg-primary-950 dark:border-primary-900 dark:text-primary-300">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Pregled prisustva za izabrani predmet — grafici po terminima, rang lista studenata po redovnosti i tabela
            izostanaka. Koristite filtere za prikaz odredenih tipova nastave ili izvoz podataka u PDF.
          </p>
        </div>

        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <BarChart size={40} className="mx-auto mb-3 opacity-30" />
            Odaberite predmet da vidite analitiku
          </div>
        )}

        {subjectId && loading && <SkeletonAnalyticsPage />}

        {subjectId && !loading && stats && (
          <>
            {availableSessionTypes.size > 1 && (
              <TypeFilterBar active={sessionTypeFilter} available={availableSessionTypes} onChange={setSessionTypeFilter} />
            )}

            <AnalyticsKpiRow stats={stats} matrix={matrix} stableEnrolledCount={stableEnrolledCount} absenceThreshold={absenceThreshold} />

            <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl w-fit">
              {INNER_TABS.map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setActiveTab(key)}
                  className={`flex px-4 py-1.5 rounded-lg text-sm font-medium transition-all items-center gap-1.5 ${activeTab === key ? "bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 shadow-sm" : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"}`}>
                  <Icon size={14} />{label}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <AnalyticsOverviewTab stats={stats} matrix={matrix} absenceThreshold={absenceThreshold} />
            )}

            {activeTab === "rang" && stats.perStudent.length > 0 && (
              <div style={{ animation: "var(--animate-fade-in-up)" }}>
                <PerformerTable stats={stats} absenceThreshold={absenceThreshold} />
              </div>
            )}

            {activeTab === "detalji" && (
              <div style={{ animation: "var(--animate-fade-in-up)" }}>
                <StudentStatsTable
                  subjectId={subjectId}
                  absenceThreshold={absenceThreshold}
                  totalSessions={stats.totalSessions}
                  filteredStats={sessionTypeFilter ? stats : undefined}
                />
              </div>
            )}
          </>
        )}

        {subjectId && !loading && !stats && sessionTypeFilter && (
          <div className="card text-center py-12 text-gray-400">
            Nema podataka za izabrani tip termina.
          </div>
        )}

        {subjectId && loading && <SkeletonTable rows={8} cols={5} />}
      </div>
      </PlanGate>
    </Layout>
  );
}
