import { useState } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, Filler,
} from "chart.js";
import Layout from "../../components/layout/UILayout";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { ComparisonBar } from "../../components/stats/ComparisonBar";
import { DistributionChart } from "../../components/stats/DistributionChart";
import { HeatMap } from "../../components/stats/HeatMap";
import { KpiCard } from "../../components/stats/KpiCard";
import { PerformerTable } from "../../components/stats/PerformerTable";
import { StudentStatsTable } from "../../components/stats/StudentStatsTable";
import { TrendChart } from "../../components/stats/TrendChart";
import { usePdfExport } from "../../hooks/usePdfExport";
import { SkeletonKpiCard, SkeletonTable, Skeleton } from "../../components/ui/Skeleton";
import { Button } from "../../components/ui/Button";
import { Subject } from "../../models/subjects/Subject";
import { useAttendanceStats, useAttendanceMatrix } from "../../hooks/useQueries";
import { BarChart, Download, Eye, Table } from "../../components/icons";
import { Grid, GitCompare } from "../../components/icons/ActionIcons";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

const tabs = [
  { key: "overview", label: "Pregled", icon: Eye },
  { key: "heatmap",  label: "Heat mapa", icon: Grid },
  { key: "compare",  label: "Poređenje", icon: GitCompare },
] as const;
type Tab = typeof tabs[number]["key"];

type MainTab = "distribucija" | "detalji";

export default function StatsPage() {
  const [subjectId, setSubjectId]             = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab]             = useState<Tab>("overview");
  const [mainTab, setMainTab]                 = useState<MainTab>("distribucija");
  const [exporting, setExporting]             = useState(false);
  const { exportStats } = usePdfExport();

  // Both queries fire in parallel — React Query deduplicates if already cached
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
          title="Statistike prisustva"
          subtitle="Detaljna analiza po predmetu"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {stats && selectedSubject && (
                <Button variant="secondary" onClick={handleExportPdf} loading={exporting} icon={<Download size={14} />}>
                  {exporting ? "Generisanje..." : "Izvoz u PDF"}
                </Button>
              )}
              <SubjectSelector value={subjectId} onChange={setSubjectId} onSubjectChange={setSelectedSubject} role="assistant" className="sm:w-64" />
            </div>
          }
        />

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
            {/* Main tabs: Aktuelna distribucija / Detalji prisustva */}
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
                Aktuelna distribucija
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
                Detalji prisustva
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiCard label="Upisanih studenata" value={matrix?.enrolledCount ?? stats.totalStudents} color="text-primary-700" delay={0} />
              <KpiCard label="Termina održano" value={stats.totalSessions} color="text-sky-600" delay={80} />
              <KpiCard label="Prosečno prisustvo" value={`${avgAttendance}%`} sub={`${stats.totalAttendances} ukupno`} color={avgAttendance >= (stats.totalSessions > 0 ? Math.round((1 - absenceThreshold / stats.totalSessions) * 100) : 70) ? "text-emerald-600" : "text-amber-600"} delay={160} />
              <KpiCard label={`U normi (≤${absenceThreshold} izost.)`} value={passing} sub={`od ${stats.perStudent.length} studenata`} color={passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"} delay={240} />
            </div>

            {/* First tab: all components except StudentStatsTable */}
            {mainTab === "distribucija" && (
              <>
                <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
                  {tabs.map((t) => {
                    const Icon = t.icon;
                    return(
                    <button key={t.key} onClick={() => setActiveTab(t.key)}
                      className={`flex px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                        activeTab === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                      }`}>
                      <Icon className="mt-1 mr-1" size={14} />
                      {t.label}
                    </button>
                    );
                  })}
                </div>

                {activeTab === "overview" && (
                  <div style={{ animation: "var(--animate-fade-in-up)" }} className="space-y-5">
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
                    {stats.perStudent.length > 0 && <PerformerTable stats={stats} absenceThreshold={absenceThreshold} />}
                  </div>
                )}

                {activeTab === "heatmap" && matrix && (
                  <div className="card" style={{ animation: "var(--animate-blur-in)" }}>
                    <SectionTitle>Matrica prisustva — student × termin</SectionTitle>
                    <p className="text-xs text-gray-400 mb-5">Zeleno = prisustvovao · Sivo = odsutan · % prikazan desno od svakog studenta</p>
                    <HeatMap matrix={matrix} />
                    {matrix.rows.length > 0 && (
                      <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded inline-block" style={{ background: "#16a34a" }} />Prisustvovao</span>
                        <span className="flex items-center gap-1.5"><span className="w-4 h-4 rounded inline-block bg-slate-100 border border-slate-200" />Odsutan</span>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "compare" && (
                  <div className="card" style={{ animation: "var(--animate-fade-in-up)" }}>
                    <SectionTitle>Poređenje studenata — izostanci vs prag ({absenceThreshold})</SectionTitle>
                    {stats.perStudent.length > 0 ? <ComparisonBar stats={stats} absenceThreshold={absenceThreshold} /> : <p className="text-sm text-gray-400 text-center py-6">Nema podataka.</p>}
                  </div>
                )}
              </>
            )}

            {/* Second tab: only StudentStatsTable */}
            {mainTab === "detalji" && (
              <div style={{ animation: "var(--animate-fade-in-up)" }}>
                <StudentStatsTable stats={stats} absenceThreshold={absenceThreshold} />
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}