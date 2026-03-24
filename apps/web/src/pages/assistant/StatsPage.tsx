import { useEffect, useState, useCallback } from "react";
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  PointElement, LineElement, Title, Tooltip, Legend, Filler,
} from "chart.js";
import Layout from "../../components/Layout";
import * as Icon from "../../components/icons";
import { SubjectSelector } from "../../components/ui/SubjectSelector";
import { Spinner } from "../../components/ui/Spinner";
import { PageHeader } from "../../components/shared/PageHeader";
import { SectionTitle } from "../../components/shared/SectionTitle";
import { attendanceService } from "../../services/attendanceService";
import type { AttendanceStats, AttendanceMatrix, Subject } from "../../types";
import { ComparisonBar } from "../../components/stats/ComparisonBar";
import { DistributionChart } from "../../components/stats/DistributionChart";
import { HeatMap } from "../../components/stats/HeatMap";
import { KpiCard } from "../../components/stats/KpiCard";
import { PerformerTable } from "../../components/stats/PerformerTable";
import { StudentStatsTable } from "../../components/stats/StudentStatsTable";
import { TrendChart } from "../../components/stats/TrendChart";
import { usePdfExport } from "../../hooks/usePdfExport";
import { SkeletonKpiCard, SkeletonTable, Skeleton } from "../../components/ui/Skeleton";

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, Title, Tooltip, Legend, Filler);

function pct(count: number, total: number) {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

const tabs = [
  { key: "overview", label: "Pregled" },
  { key: "heatmap",  label: "Heat mapa" },
  { key: "compare",  label: "Poređenje" },
] as const;
type Tab = typeof tabs[number]["key"];

export default function StatsPage() {
  const [subjectId, setSubjectId]             = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [stats, setStats]                     = useState<AttendanceStats | null>(null);
  const [matrix, setMatrix]                   = useState<AttendanceMatrix | null>(null);
  const [loading, setLoading]                 = useState(false);
  const [activeTab, setActiveTab]             = useState<Tab>("overview");
  const [exporting, setExporting]             = useState(false);
  const { exportStats } = usePdfExport();

  const load = useCallback(async (id: number) => {
    setLoading(true); setStats(null); setMatrix(null);
    try {
      const [sRes, mRes] = await Promise.all([attendanceService.getStats(id), attendanceService.getMatrix(id)]);
      setStats(sRes.data); setMatrix(mRes.data);
    } catch {
      //
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (subjectId) load(subjectId); }, [subjectId, load]);

  const absenceThreshold   = selectedSubject?.absenceThreshold ?? 5; // broj dozvoljenih izostanaka

  const avgAttendance = stats && stats.totalSessions > 0 && stats.perStudent.length > 0
    ? pct(stats.perStudent.reduce((sum, s) => sum + parseInt(s.count), 0) / stats.perStudent.length, stats.totalSessions) : 0;
  // Student "prolazi" ako je broj izostanaka <= prag
  const passing = stats ? stats.perStudent.filter((s) => (stats.totalSessions - parseInt(s.count)) <= absenceThreshold).length : 0;

  const handleExportPdf = async () => {
    if (!stats || !selectedSubject) return;
    setExporting(true);
    await exportStats(stats, matrix, selectedSubject);
    setExporting(false);
  };

  return (
    <Layout>
      <div className="space-y-5">
        <PageHeader
          title="Statistike prisustva"
          subtitle="Detaljna analiza po predmetu"
          action={
            <div className="flex items-center gap-2 flex-wrap">
              {/* Feature 2: PDF export */}
              {stats && selectedSubject && (
                <button
                  onClick={handleExportPdf}
                  disabled={exporting}
                  className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-all active:scale-95 disabled:opacity-60"
                >
                  {exporting ? (
                    <><Spinner size={14} /><span>Generisanje...</span></>
                  ) : (
                    <>
                      <Icon.Download size={14} />
                      <span>Izvoz u PDF</span>
                    </>
                  )}
                </button>
              )}
              <SubjectSelector value={subjectId} onChange={setSubjectId} onSubjectChange={setSelectedSubject} role="assistant" className="sm:w-64" />
            </div>
          }
        />

        {!subjectId && (
          <div className="text-center text-gray-400 py-16 card">
            <Icon.BarChart size={40} className="mx-auto mb-3 opacity-30" />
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
            <div style={{ animation: "var(--animate-fade-in-up)" }}>
              <StudentStatsTable stats={stats} absenceThreshold={absenceThreshold} />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <KpiCard label="Upisanih studenata" value={matrix?.enrolledCount ?? stats.totalStudents} color="text-primary-700" delay={0} />
              <KpiCard label="Termina održano" value={stats.totalSessions} color="text-sky-600" delay={80} />
              <KpiCard label="Prosečno prisustvo" value={`${avgAttendance}%`} sub={`${stats.totalAttendances} ukupno`} color={avgAttendance >= (stats && stats.totalSessions > 0 ? Math.round((1 - absenceThreshold / stats.totalSessions) * 100) : 70) ? "text-emerald-600" : "text-amber-600"} delay={160} />
              <KpiCard label={`U normi (≤${absenceThreshold} izost.)`} value={passing} sub={`od ${stats.perStudent.length} studenata`} color={passing === stats.perStudent.length ? "text-emerald-600" : "text-red-500"} delay={240} />
            </div>

            <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
              {tabs.map((t) => (
                <button key={t.key} onClick={() => setActiveTab(t.key)}
                  className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${activeTab === t.key ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                  {t.label}
                </button>
              ))}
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
      </div>
    </Layout>
  );
}
