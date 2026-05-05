// Assistant page with attendance charts, KPI cards, performer tables, and reports.
import { useState, useMemo, useEffect } from "react";
import { resolveTotalStudents } from "../../utils/math";
import Layout from "../../components/layout/UILayout";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { usePdfActions } from "../../hooks/usePdfActions";
import { Button } from "../../components/ui/forms/Button";
import { Subject } from "../../models/subjects/Subject";
import { useAttendanceStats, useAttendanceMatrix, useSessions } from "../../hooks/useQueries";
import { BarChart, Download, Eye, Table, FileText, Trophy, Printer, Info } from "../../components/icons";
import { GitCompare } from "../../components/icons/ActionIcons";
import { ReportsTab } from "../../components/report/ReportsTab";
import { AnalyticsKpiRow } from "../../components/analytics/AnalyticsKpiRow";
import { AnalyticsOverviewTab } from "../../components/analytics/AnalyticsOverviewTab";
import { ComparisonBar } from "../../components/analytics/charts/ComparisonBar";
import { PerformerTable } from "../../components/analytics/tables/PerformerTable";
import { StudentStatsTable } from "../../components/analytics/tables/StudentStatsTable";
import { SectionTitle } from "../../components/shared/SectionTitle";
import type { AnalyticsTab, AnalyticsMainTab } from "../../types/analyticsTypes";
import type { SessionType } from "../../constants/SessionTypes";
import { TypeFilterBar } from "../../components/sessions/TypeFilterBar";
import type { AttendanceMatrix } from "../../models/attendance/AttendanceStats";
import { SkeletonAnalyticsPage } from "../../components/ui/skeleton/AnalyticsSkeleton";
import { SkeletonTable } from "../../components/ui/skeleton/TableSkeletons";

const INNER_TABS = [
  { key: "overview" as AnalyticsTab, label: "Pregled", icon: Eye },
  { key: "performers" as AnalyticsTab, label: "Najbolji", icon: Trophy },
  { key: "compare" as AnalyticsTab, label: "Poređenje", icon: GitCompare },
];

const MAIN_TABS = [
  { key: "distribucija" as AnalyticsMainTab, label: "Trendovi", Icon: BarChart },
  { key: "detalji" as AnalyticsMainTab, label: "Detalji", Icon: Table },
  { key: "izvestaji" as AnalyticsMainTab, label: "Izveštaji", Icon: FileText },
] as const;


export default function AnalyticsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [mainTab, setMainTab] = useState<AnalyticsMainTab>("distribucija");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const { exporting, printing, handleExportPdf, handlePrintPdf } = usePdfActions();

  // Reset filter when subject changes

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

    // Build per-sessionNumber attendance count from the matrix (uses session IDs,
    // so only counts attendances that belong to the filtered session type).
    const sessionNumToCount = new Map<number, number>();
    for (const typedSession of typedSessions) {
      const sid = typedSession.id;
      let count = 0;
      for (const row of matrixRaw.rows) {
        if (row.sessions[sid]) count++;
      }
      // Accumulate in case the same sessionNumber appears multiple times for this type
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
      <div className="space-y-5">

        <PageHeader
          icon={<BarChart size={18} className="text-primary-600 mt-1" />}
          title="Statistike i izveštaji"
          subtitle="Detaljna analiza prisustva po predmetu i periodični izveštaji"
          action={
            <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <SubjectSelector
                value={subjectId}
                onChange={setSubjectId}
                onSubjectChange={setSelectedSubject}
                role="assistant"
                className="sm:w-90"
              />
              {statsRaw && selectedSubject && mainTab !== "izvestaji" && (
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

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>
            Pregled prisustva za izabrani predmet — grafici po terminima, rang lista studenata po redovnosti i periodični
            izveštaji. Koristite filtere za prikaz određenih tipova nastave ili izvoz podataka u PDF.
          </p>
        </div>

        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          {MAIN_TABS.map(({ key, label, Icon }) => (
            <button key={key} onClick={() => setMainTab(key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${mainTab === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
              <Icon size={14} />{label}
            </button>
          ))}
        </div>

        {mainTab === "distribucija" && (
          <>
            {subjectId && loading && (
              <SkeletonAnalyticsPage />
            )}
            {subjectId && !loading && stats && (
              <>
                {availableSessionTypes.size > 1 && (
                  <TypeFilterBar active={sessionTypeFilter} available={availableSessionTypes} onChange={setSessionTypeFilter} />
                )}
                <AnalyticsKpiRow stats={stats} matrix={matrix} stableEnrolledCount={stableEnrolledCount} absenceThreshold={absenceThreshold} />
                <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                  {INNER_TABS.map(({ key, label, icon: Icon }) => (
                    <button key={key} onClick={() => setActiveTab(key)}
                      className={`flex px-4 py-1.5 rounded-lg text-sm font-medium transition-all items-center gap-1.5 ${activeTab === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                      <Icon size={14} />{label}
                    </button>
                  ))}
                </div>
                {activeTab === "overview" && (
                  <AnalyticsOverviewTab stats={stats} matrix={matrix} absenceThreshold={absenceThreshold} />
                )}
                {activeTab === "compare" && (
                  <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
                    <SectionTitle>Poređenje studenata — izostanci/prag ({absenceThreshold})</SectionTitle>
                    {stats.perStudent.length > 0
                      ? <ComparisonBar stats={stats} absenceThreshold={absenceThreshold} />
                      : <p className="text-sm text-gray-400 text-center py-6">Nema podataka.</p>}
                  </div>
                )}
                {activeTab === "performers" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }}>
                    {stats.perStudent.length > 0
                      ? <PerformerTable stats={stats} absenceThreshold={absenceThreshold} />
                      : <div className="card text-center py-8 text-gray-400">Nema podataka o studentima.</div>}
                  </div>
                )}
              </>
            )}
            {subjectId && !loading && !stats && sessionTypeFilter && (
              <div className="card text-center py-12 text-gray-400">
                Nema podataka za izabrani tip termina.
              </div>
            )}
          </>
        )}

        {mainTab === "detalji" && (
          <>
            {!subjectId && (
              <div className="text-center text-gray-400 py-16 card">
                <Table size={40} className="mx-auto mb-3 opacity-30" />
                Odaberite predmet da vidite detalje prisustva
              </div>
            )}
            {subjectId && loading && <SkeletonTable rows={8} cols={5} />}
            {subjectId && !loading && stats && (
              <>
                {availableSessionTypes.size > 1 && (
                  <TypeFilterBar active={sessionTypeFilter} available={availableSessionTypes} onChange={setSessionTypeFilter} />
                )}
                <div style={{ animation: "var(--animate-fade-in-up)" }}>
                  <StudentStatsTable stats={stats} absenceThreshold={absenceThreshold} />
                </div>
              </>
            )}
          </>
        )}

        {mainTab === "izvestaji" && <ReportsTab />}
      </div>
    </Layout>
  );
}