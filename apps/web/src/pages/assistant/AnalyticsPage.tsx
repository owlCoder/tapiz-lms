// Assistant page with attendance charts, KPI cards, performer tables, and reports.
import { useState, useMemo, useEffect } from "react";
import { resolveTotalStudents } from "../../utils/math";
import Layout from "../../components/layout/UILayout";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { usePdfActions } from "../../hooks/usePdfActions";
import { SkeletonTable } from "../../components/ui/feedback/Skeleton";
import { Button } from "../../components/ui/forms/Button";
import { Subject } from "../../models/subjects/Subject";
import { useAttendanceStats, useAttendanceMatrix, useSessions } from "../../hooks/useQueries";
import { BarChart, Download, Eye, Table, FileText, Trophy, Printer } from "../../components/icons";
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

const INNER_TABS = [
  { key: "overview"   as AnalyticsTab, label: "Pregled",   icon: Eye       },
  { key: "performers" as AnalyticsTab, label: "Najbolji",  icon: Trophy    },
  { key: "compare"    as AnalyticsTab, label: "Poređenje", icon: GitCompare },
];

const MAIN_TABS = [
  { key: "distribucija" as AnalyticsMainTab, label: "Trendovi",  Icon: BarChart  },
  { key: "detalji"      as AnalyticsMainTab, label: "Detalji",   Icon: Table     },
  { key: "izvestaji"    as AnalyticsMainTab, label: "Izveštaji", Icon: FileText  },
] as const;


export default function AnalyticsPage() {
  const [subjectId, setSubjectId]             = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab]             = useState<AnalyticsTab>("overview");
  const [mainTab, setMainTab]                 = useState<AnalyticsMainTab>("distribucija");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const { exporting, printing, handleExportPdf, handlePrintPdf } = usePdfActions();

  // Reset filter when subject changes

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSessionTypeFilter(null); }, [subjectId]);

  const { data: statsRaw, isLoading: loadingStats }   = useAttendanceStats(subjectId);
  const { data: matrixRaw, isLoading: loadingMatrix } = useAttendanceMatrix(subjectId);
  const { data: sessions = [] }                       = useSessions(subjectId);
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

    const typedSessions    = sessions.filter((s) => s.sessionType === sessionTypeFilter);
    const typedSessionIds  = new Set(typedSessions.map((s) => s.id));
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

    const totalSessions    = filteredPerSession.length;
    const totalAttendances = filteredPerStudent.reduce((a, s) => a + parseInt(s.count), 0);
    const totalStudents    = resolveTotalStudents(statsRaw.totalStudents);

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

  const stats            = filteredStats;
  const matrix           = filteredMatrix;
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
  <div className="space-y-5 animate-pulse">
    {/* KPI cards row */}
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-primary-50 bg-white shadow-sm p-4 space-y-2">
          <div className="h-3 bg-gray-200 rounded w-24" />
          <div className="h-7 bg-gray-200 rounded w-16" />
          <div className="h-2 bg-gray-200 rounded w-32" />
        </div>
      ))}
    </div>

    {/* Type filter bar skeleton */}
    <div className="flex gap-2">
      <div className="h-8 bg-gray-200 rounded-full w-20" />
      <div className="h-8 bg-gray-200 rounded-full w-24" />
      <div className="h-8 bg-gray-200 rounded-full w-28" />
    </div>

    {/* Inner tabs skeleton (overview, compare, performers) */}
    <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
      {[1, 2, 3].map((i) => (
        <div key={i} className="px-4 py-1.5 rounded-lg w-24 h-8 bg-gray-200" />
      ))}
    </div>

    {/* Content area depending on activeTab – we show a generic skeleton that looks like Overview + Compare + Performers combined */}
    <div className="space-y-5">
      {/* Overview content skeleton */}
      <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5 space-y-4">
        <div className="h-4 bg-gray-200 rounded w-40" />
        <div className="grid md:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-2 bg-gray-200 rounded w-20" />
              <div className="h-8 bg-gray-200 rounded w-full" />
            </div>
          ))}
        </div>
        <div className="h-40 bg-gray-100 rounded-lg mt-4" />
      </div>

      {/* Compare skeleton (bar chart) */}
      <div className="rounded-xl border border-primary-50 bg-white shadow-sm p-5 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-48" />
        <div className="flex items-end gap-2 h-40">
          {[65, 45, 80, 30, 70, 55, 90, 40, 75, 60].map((h, i) => (
            <div key={i} className="flex-1 bg-gray-200 rounded-t" style={{ height: `${h}%` }} />
          ))}
        </div>
      </div>

      {/* Performers skeleton (top students table) */}
      <div className="rounded-xl border border-primary-50 bg-white shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100">
          <div className="h-4 bg-gray-200 rounded w-32" />
        </div>
        <div className="divide-y divide-gray-100">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="p-3 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-gray-200" />
                <div className="space-y-1">
                  <div className="h-3 bg-gray-200 rounded w-32" />
                  <div className="h-2 bg-gray-200 rounded w-24" />
                </div>
              </div>
              <div className="h-6 w-12 bg-gray-200 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  </div>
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