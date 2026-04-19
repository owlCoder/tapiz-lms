// Assistant page with attendance charts, KPI cards, performer tables, and reports.
import { useState, useMemo } from "react";
import Layout from "../../components/layout/UILayout";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { usePdfExport } from "../../hooks/usePdfExport";
import { SkeletonKpiCard, SkeletonTable, Skeleton } from "../../components/ui/feedback/Skeleton";
import { Button } from "../../components/ui/forms/Button";
import { Subject } from "../../models/subjects/Subject";
import { useAttendanceStats, useAttendanceMatrix, useSessions } from "../../hooks/useQueries";
import { BarChart, Download, Eye, Table, FileText, Trophy, Printer } from "../../components/icons";
import { GitCompare } from "../../components/icons/ActionIcons";
import { ReportsTab } from "../../components/report/ReportsTab";
import { KpiCard } from "../../components/analytics/cards/KpiCard";
import { AbsenceSpikesChart } from "../../components/analytics/charts/AbsenceSpikesChart";
import { ComparisonBar } from "../../components/analytics/charts/ComparisonBar";
import { CumulativeAttendanceChart } from "../../components/analytics/charts/CumulativeAttendanceChart";
import { DistributionChart } from "../../components/analytics/charts/DistributionChart";
import { TrendChart } from "../../components/analytics/charts/TrendChart";
import { PerformerTable } from "../../components/analytics/tables/PerformerTable";
import { StudentStatsTable } from "../../components/analytics/tables/StudentStatsTable";
import { useToast } from "../../hooks/useToast";
import { pct } from "../../utils/math";
import type { AnalyticsTab, AnalyticsMainTab } from "../../types/analyticsTypes";
import { SessionType } from "../../constants/SessionTypes";
import { TypeFilterBar } from "../../components/sessions/TypeFilterBar";
import { AttendanceMatrix } from "../../models/attendance/AttendanceStats";

const tabs = [
  { key: "overview" as AnalyticsTab,   label: "Pregled",  icon: Eye       },
  { key: "performers" as AnalyticsTab, label: "Najbolji", icon: Trophy    },
  { key: "compare" as AnalyticsTab,    label: "Poređenje",icon: GitCompare },
];

export default function StatsPage() {
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [mainTab, setMainTab] = useState<AnalyticsMainTab>("distribucija");
  const [exporting, setExporting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const { exportStats, getStatsPdfBlob } = usePdfExport();

  const { data: statsRaw, isLoading: loadingStats } = useAttendanceStats(subjectId);
  const { data: matrixRaw, isLoading: loadingMatrix } = useAttendanceMatrix(subjectId);

  // Keep last resolved enrolledCount so the KPI card never flickers to undefined
  // between invalidation and the refetch completing.
  const [stableEnrolledCount, setStableEnrolledCount] = useState<number | null>(null);
  if (matrixRaw && matrixRaw.enrolledCount !== stableEnrolledCount) {
    setStableEnrolledCount(matrixRaw.enrolledCount);
  }
  const { data: sessions = [] } = useSessions(subjectId);
  const loading = loadingStats || loadingMatrix;
  const { showToast } = useToast();

  // Available session types from sessions
  const availableSessionTypes = useMemo(() => {
    return new Set(sessions.map(s => s.sessionType as SessionType));
  }, [sessions]);

  // Filter matrix and stats by selected session type
  const { filteredStats, filteredMatrix } = useMemo(() => {
  if (!statsRaw || !matrixRaw || !subjectId) {
    return { filteredStats: null, filteredMatrix: null };
  }

  if (!sessionTypeFilter) {
    return { filteredStats: statsRaw, filteredMatrix: matrixRaw };
  }

  // Get session numbers and IDs of the selected type
  const filteredSessions = sessions.filter(s => s.sessionType === sessionTypeFilter);
  const filteredSessionIds = filteredSessions.map(s => s.id);
  // Use a Set to get unique session numbers for this type only
  const filteredSessionNumberSet = new Set(filteredSessions.map(s => s.sessionNumber));

  if (filteredSessionNumberSet.size === 0) {
    return { filteredStats: null, filteredMatrix: null };
  }

  // 1. Filter perSession stats by sessionNumber.
  // The backend may return multiple perSession entries with the same sessionNumber
  // when different session types share the same number (e.g. "Predavanja" termin 1
  // and "Računarske vežbe" termin 1). We limit to exactly one entry per unique
  // session number in the selected type to avoid duplicates in charts.
  const seenSessionNumbers = new Set<number>();
  const filteredPerSession = statsRaw.perSession.filter(s => {
    const num = Number(s.sessionNumber);
    if (filteredSessionNumberSet.has(num) && !seenSessionNumbers.has(num)) {
      seenSessionNumbers.add(num);
      return true;
    }
    return false;
  });

  // 2. Recalculate perStudent counts using matrix rows (match by indexNumber)
  // Create a map from indexNumber to attended count for filtered sessions
  const indexToAttendedCount = new Map<string, number>();
  for (const row of matrixRaw.rows) {
    let attended = 0;
    for (const sid of filteredSessionIds) {
      if (row.sessions[sid]) attended++;
    }
    indexToAttendedCount.set(row.indexNumber, attended);
  }

  const filteredPerStudent = statsRaw.perStudent.map(studentStat => {
    const attended = indexToAttendedCount.get(studentStat.indexNumber) ?? 0;
    return {
      ...studentStat,
      count: String(attended),
    };
  });

  const totalSessions = filteredPerSession.length;
  const totalAttendances = filteredPerStudent.reduce((sum, s) => sum + parseInt(s.count), 0);

  const filteredStatsResult = {
    ...statsRaw,
    totalSessions,
    totalAttendances,
    perSession: filteredPerSession,
    perStudent: filteredPerStudent,
  };

  // 3. Update matrix rows: keep all rows, only adjust totalCount (as number)
  const filteredMatrixResult: AttendanceMatrix = {
    ...matrixRaw,
    totalSessions,
    rows: matrixRaw.rows.map(row => ({
      ...row,
      totalCount: indexToAttendedCount.get(row.indexNumber) ?? 0,
    })),
  };

  return { filteredStats: filteredStatsResult, filteredMatrix: filteredMatrixResult };
}, [statsRaw, matrixRaw, sessions, sessionTypeFilter, subjectId]);
  const stats = filteredStats;
  const matrix = filteredMatrix;

  const absenceThreshold = selectedSubject?.absenceThreshold ?? 5;

  const avgAttendance =
    stats && stats.totalSessions > 0 && stats.perStudent.length > 0
      ? pct(
          stats.perStudent.reduce((sum, s) => sum + parseInt(s.count), 0) /
            stats.perStudent.length,
          stats.totalSessions,
        )
      : 0;

  const passing = stats
    ? stats.perStudent.filter(
        (s) => stats.totalSessions - parseInt(s.count) <= absenceThreshold,
      ).length
    : 0;

  const handleExportPdf = async () => {
    if (!statsRaw || !selectedSubject) return;
    setExporting(true);
    // Export full (unfiltered) stats; you can change to filteredStats if desired
    await exportStats(statsRaw, matrixRaw ?? null, selectedSubject);
    setExporting(false);
  };

  const handlePrintPdf = async () => {
    if (!statsRaw || !selectedSubject) return;
    setPrinting(true);
    let iframe: HTMLIFrameElement | null = null;
    let url = "";
    try {
      const pdfBlob = await getStatsPdfBlob(statsRaw, matrixRaw ?? null, selectedSubject);
      url = URL.createObjectURL(pdfBlob);
      iframe = document.createElement("iframe");
      iframe.style.display = "none";
      iframe.src = url;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        iframe?.contentWindow?.print();
        const checkClosed = setInterval(() => {
          if (!iframe?.contentWindow || iframe.contentWindow.closed) {
            clearInterval(checkClosed);
            document.body.removeChild(iframe!);
            URL.revokeObjectURL(url);
            setPrinting(false);
          }
        }, 500);
        setTimeout(() => {
          clearInterval(checkClosed);
          if (iframe && document.body.contains(iframe)) {
            document.body.removeChild(iframe);
            URL.revokeObjectURL(url);
            setPrinting(false);
          }
        }, 15000);
      };
    } catch {
      showToast("Greška pri generisanju PDF-a za štampanje", false);
      setPrinting(false);
      if (url) URL.revokeObjectURL(url);
      if (iframe && document.body.contains(iframe)) document.body.removeChild(iframe);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Layout>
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
                  <Button
                    variant="secondary"
                    onClick={handleExportPdf}
                    loading={exporting}
                    icon={<Download size={14} />}
                    className="whitespace-nowrap"
                  >
                    {exporting ? "Generisanje..." : "Izvoz u PDF"}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={handlePrintPdf}
                    loading={printing}
                    icon={<Printer size={14} />}
                    className="whitespace-nowrap"
                  >
                    {printing ? "Priprema..." : "Štampanje"}
                  </Button>
                </div>
              )}
            </div>
          }
        />

        {/* Main tabs (Trendovi, Detalji, Izveštaji) */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          {(
            [
              { key: "distribucija" as AnalyticsMainTab, label: "Trendovi", Icon: BarChart },
              { key: "detalji" as AnalyticsMainTab,      label: "Detalji",  Icon: Table   },
              { key: "izvestaji" as AnalyticsMainTab,    label: "Izveštaji",Icon: FileText },
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              onClick={() => setMainTab(key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                mainTab === key
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>

        {mainTab === "distribucija" && (
          <>
            {!subjectId && (
              <div className="text-center text-gray-400 py-16 card">
                <BarChart size={40} className="mx-auto mb-3 opacity-30" />
                Odaberite predmet da vidite statistike
              </div>
            )}

            {subjectId && loading && (
              <div className="space-y-5" style={{ animation: "var(--animate-fade-in-up)" }}>
                <SkeletonTable rows={6} cols={5} />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[0, 1, 2, 3].map((i) => (
                    <SkeletonKpiCard key={i} delay={i * 80} />
                  ))}
                </div>
                <div className="card">
                  <Skeleton className="h-4 w-32 mb-4" />
                  <div className="flex items-end gap-2 h-40">
                    {[60, 80, 45, 90, 70, 55, 85, 40, 75, 65].map((h, i) => (
                      <div
                        key={i}
                        className="skeleton flex-1 rounded-t"
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {subjectId && !loading && stats && (
              <>
                {/* Session type filter bar */}
                {availableSessionTypes.size > 0 && (
                  <div className="flex justify-end">
                    <TypeFilterBar
                      active={sessionTypeFilter}
                      available={availableSessionTypes}
                      onChange={setSessionTypeFilter}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <KpiCard
                    label="Upisanih studenata"
                    value={stableEnrolledCount ?? matrix?.enrolledCount ?? (Array.isArray(stats.totalStudents) ? Number((stats.totalStudents as unknown as [{count:string}])[0]?.count ?? 0) : stats.totalStudents)}
                    color="text-primary-700"
                    delay={0}
                  />
                  <KpiCard
                    label="Termina održano"
                    value={stats.totalSessions}
                    color="text-sky-600"
                    delay={80}
                  />
                  <KpiCard
                    label="Prosečno prisustvo"
                    value={`${avgAttendance}%`}
                    sub={`${stats.totalAttendances} ukupno`}
                    color={
                      avgAttendance >=
                      (stats.totalSessions > 0
                        ? Math.round((1 - absenceThreshold / stats.totalSessions) * 100)
                        : 70)
                        ? "text-emerald-600"
                        : "text-amber-600"
                    }
                    delay={160}
                  />
                  <KpiCard
                    label={`U normi (≤${absenceThreshold} izost.)`}
                    value={passing}
                    sub={`od ${stats.perStudent.length} studenata`}
                    color={
                      passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"
                    }
                    delay={240}
                  />
                </div>

                <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                  {tabs.map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.key}
                        onClick={() => setActiveTab(t.key)}
                        className={`flex px-4 py-1.5 rounded-lg text-sm font-medium transition-all items-center gap-1.5 ${
                          activeTab === t.key
                            ? "bg-white text-gray-900 shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                      >
                        <Icon size={14} />
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {activeTab === "overview" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }} className="space-y-5">
                    {stats.perSession.length > 0 && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="card">
                          <SectionTitle>Trend prisustva po terminu</SectionTitle>
                          <p className="text-xs text-primary-600 mb-4">
                            Trend ukupnog broja evidentiranih prisustva po terminima
                          </p>
                          <TrendChart stats={stats} />
                        </div>
                        <div className="card">
                          <SectionTitle>Distribucija prisustva studenata</SectionTitle>
                          <p className="text-xs text-primary-600 mb-4">
                            Broj studenata po procentu prisustva u normi ≤{absenceThreshold}{" "}
                            izostanaka
                          </p>
                          {matrix && <DistributionChart matrix={matrix} />}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className="card">
                        <SectionTitle>Kumulativni napredak prisustva</SectionTitle>
                        <p className="text-xs text-primary-600 mb-4">
                          Ukupno evidentiranih prisustava kroz termine
                        </p>
                        <CumulativeAttendanceChart stats={stats} />
                      </div>
                      <div className="card">
                        <SectionTitle>Neuobičajeni trend odsustva</SectionTitle>
                        <p className="text-xs text-primary-600 mb-4">
                          Termini sa neuobičajeno visokim odsustvom (crveni stubići &gt; 20%)
                        </p>
                        <AbsenceSpikesChart stats={stats} thresholdPercent={20} />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "compare" && (
                  <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
                    <SectionTitle>
                      Poređenje studenata — izostanci/prag ({absenceThreshold})
                    </SectionTitle>
                    {stats.perStudent.length > 0 ? (
                      <ComparisonBar stats={stats} absenceThreshold={absenceThreshold} />
                    ) : (
                      <p className="text-sm text-gray-400 text-center py-6">Nema podataka.</p>
                    )}
                  </div>
                )}

                {activeTab === "performers" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }}>
                    {stats.perStudent.length > 0 ? (
                      <PerformerTable stats={stats} absenceThreshold={absenceThreshold} />
                    ) : (
                      <div className="card text-center py-8 text-gray-400">
                        Nema podataka o studentima.
                      </div>
                    )}
                  </div>
                )}
              </>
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
              <div style={{ animation: "var(--animate-fade-in-up)" }}>
                <StudentStatsTable stats={stats} absenceThreshold={absenceThreshold} />
              </div>
            )}
          </>
        )}

        {mainTab === "izvestaji" && <ReportsTab />}
      </div>
    </Layout>
  );
}