import { useState } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, Filler,
} from "chart.js";
import Layout from "../../components/layout/UILayout";
import { SubjectSelector } from "../../components/ui/forms/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { usePdfExport } from "../../hooks/usePdfExport";
import { SkeletonKpiCard, SkeletonTable, Skeleton } from "../../components/ui/feedback/Skeleton";
import { Button } from "../../components/ui/forms/Button";
import { Subject } from "../../models/subjects/Subject";
import { useAttendanceStats, useAttendanceMatrix } from "../../hooks/useQueries";
import { BarChart, Download, Eye, Table, FileText, Trophy } from "../../components/icons";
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

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

const tabs = [
  { key: "overview", label: "Pregled", icon: Eye },
  { key: "performers", label: "Najuspešniji", icon: Trophy },
  { key: "compare",  label: "Poređenje", icon: GitCompare },
] as const;
type Tab = typeof tabs[number]["key"];

type MainTab = "distribucija" | "detalji" | "izvestaji";

export default function StatsPage() {
  const [subjectId, setSubjectId]             = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab]             = useState<Tab>("overview");
  const [mainTab, setMainTab]                 = useState<MainTab>("distribucija");
  const [exporting, setExporting]             = useState(false);
  const { exportStats } = usePdfExport();

  const { data: stats,  isLoading: loadingStats  } = useAttendanceStats(subjectId);
  const { data: matrix, isLoading: loadingMatrix } = useAttendanceMatrix(subjectId);
  const loading = loadingStats || loadingMatrix;

  const absenceThreshold = selectedSubject?.absenceThreshold ?? 5;

  const avgAttendance = stats && stats.totalSessions > 0 && stats.perStudent.length > 0
    ? pct(stats.perStudent.reduce((sum, s) => sum + parseInt(s.count), 0) / stats.perStudent.length, stats.totalSessions)
    : 0;
  const passing = stats
    ? stats.perStudent.filter((s) => (stats.totalSessions - parseInt(s.count)) <= absenceThreshold).length
    : 0;

  const handleExportPdf = async () => {
    if (!stats || !selectedSubject) return;
    setExporting(true);
    await exportStats(stats, matrix ?? null, selectedSubject);
    setExporting(false);
  };

  return (
    <Layout>
      <div className="space-y-5">
        <PageHeader
          icon={<BarChart size={18} className="text-primary-600 mt-1" />}
          title="Statistike i izveštaji"
          subtitle="Detaljna analiza prisustva po predmetu i periodični izveštaji"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {stats && selectedSubject && mainTab !== "izvestaji" && (
                <Button variant="secondary" onClick={handleExportPdf} loading={exporting} icon={<Download size={14} />}>
                  {exporting ? "Generisanje..." : "Izvoz u PDF"}
                </Button>
              )}
              <SubjectSelector value={subjectId} onChange={setSubjectId} onSubjectChange={setSelectedSubject} role="assistant" className="sm:w-64" />
            </div>
          }
        />

        {/* Main tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          <button
            onClick={() => setMainTab("distribucija")}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
              mainTab === "distribucija"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <BarChart size={14} />
            Trendovi
          </button>
          <button
            onClick={() => setMainTab("detalji")}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
              mainTab === "detalji"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Table size={14} />
            Detalji
          </button>
          <button
            onClick={() => setMainTab("izvestaji")}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
              mainTab === "izvestaji"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <FileText size={14} />
            Izveštaji
          </button>
        </div>

        {/* Aktuelna distribucija tab */}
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
                  {[0, 1, 2, 3].map(i => <SkeletonKpiCard key={i} delay={i * 80} />)}
                </div>
                <div className="card">
                  <Skeleton className="h-4 w-32 mb-4" />
                  <div className="flex items-end gap-2 h-40">
                    {[60, 80, 45, 90, 70, 55, 85, 40, 75, 65].map((h, i) => (
                      <div key={i} className="skeleton flex-1 rounded-t" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {subjectId && !loading && stats && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <KpiCard label="Upisanih studenata" value={matrix?.enrolledCount ?? stats.totalStudents} color="text-primary-700" delay={0} />
                  <KpiCard label="Termina održano" value={stats.totalSessions} color="text-sky-600" delay={80} />
                  <KpiCard label="Prosečno prisustvo" value={`${avgAttendance}%`} sub={`${stats.totalAttendances} ukupno`} color={avgAttendance >= (stats.totalSessions > 0 ? Math.round((1 - absenceThreshold / stats.totalSessions) * 100) : 70) ? "text-emerald-600" : "text-amber-600"} delay={160} />
                  <KpiCard label={`U normi (≤${absenceThreshold} izost.)`} value={passing} sub={`od ${stats.perStudent.length} studenata`} color={passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"} delay={240} />
                </div>

                {/* Sub‑tabs: Pregled, Poređenje, Najuspešniji */}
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
                    {/* First row: Trend + Distribution */}
                    {stats.perSession.length > 0 && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        <div className="card"><SectionTitle>Trend prisustva po terminu</SectionTitle><TrendChart stats={stats} /></div>
                        <div className="card">
                          <SectionTitle>Distribucija prisustva studenata</SectionTitle>
                          <p className="text-xs text-gray-400 mb-4">Broj studenata po procentu prisustva — tamno = u normi (≤{absenceThreshold} izostanaka)</p>
                          {matrix && <DistributionChart matrix={matrix} />}
                        </div>
                      </div>
                    )}

                    {/* Second row: Cumulative + Absence spikes */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <div className="card">
                        <SectionTitle>Kumulativni napredak prisustva</SectionTitle>
                        <p className="text-xs text-gray-400 mb-4">Ukupno evidentiranih prisustava kroz termine</p>
                        <CumulativeAttendanceChart stats={stats} />
                      </div>
                      <div className="card">
                        <SectionTitle>Neuobičajeni trend odsustva</SectionTitle>
                        <p className="text-xs text-gray-400 mb-4">Termini sa neuobičajeno visokim odsustvom (crveni stubići &gt; 20%)</p>
                        <AbsenceSpikesChart stats={stats} thresholdPercent={20} />
                      </div>
                    </div>

                    {/* PerformerTable removed from here – moved to its own tab */}
                  </div>
                )}

                {activeTab === "compare" && (
                  <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
                    <SectionTitle>Poređenje studenata — izostanci vs prag ({absenceThreshold})</SectionTitle>
                    {stats.perStudent.length > 0 ? <ComparisonBar stats={stats} absenceThreshold={absenceThreshold} /> : <p className="text-sm text-gray-400 text-center py-6">Nema podataka.</p>}
                  </div>
                )}

                {activeTab === "performers" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }}>
                    {stats.perStudent.length > 0 ? (
                      <PerformerTable stats={stats} absenceThreshold={absenceThreshold} />
                    ) : (
                      <div className="card text-center py-8 text-gray-400">Nema podataka o studentima.</div>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* Detalji prisustva tab */}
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

        {/* Izveštaji tab */}
        {mainTab === "izvestaji" && <ReportsTab />}
      </div>
    </Layout>
  );
}