import { useState, useCallback } from "react";
import Layout from "../../components/layout/UILayout";
import { PageHeader } from "../../components/shared/PageHeader";
import { Button } from "../../components/ui/Button";
import { SubjectReportCard } from "../../components/report/SubjectReportCard";
import { Skeleton } from "../../components/ui/Skeleton";
import { SubjectReport } from "../../models/reports/SubjectReport";
import { reportService } from "../../services/reportService";
import { Alert, CalendarMonth, CalendarWeek, FileText, Repeat, Report } from "../../components/icons";

type Period = "weekly" | "monthly";

export default function ReportPage() {
  const [period, setPeriod]           = useState<Period>("weekly");
  const [reports, setReports]         = useState<SubjectReport[]>([]);
  const [loading, setLoading]         = useState(false);
  const [loaded, setLoaded]           = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  const load = useCallback(async (p: Period) => {
    setLoading(true); setLoaded(false); setReports([]); setExpandedIds(new Set());
    try {
      const res = p === "weekly" ? await reportService.getWeekly() : await reportService.getMonthly();
      setReports(res.data.reports);
      const riskIds = new Set(res.data.reports.filter((r) => r.studentsAtRisk.length > 0).map((r) => r.subjectId));
      setExpandedIds(riskIds.size > 0 ? riskIds : new Set(res.data.reports.slice(0, 1).map((r) => r.subjectId)));
    } catch { setReports([]); }
    finally { setLoading(false); setLoaded(true); }
  }, []);

  const handlePeriodChange = (p: Period) => { setPeriod(p); load(p); };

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
    const end   = new Date(reports[0].periodEnd);
    return `${start.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit" })} – ${end.toLocaleDateString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
  };

  return (
    <Layout>
      <div className="space-y-5">
        <PageHeader
          icon={<Report size={18} className="text-primary-600 mt-1" />}
          title="Izveštaji"
          subtitle={loaded ? `${reports.length} predmeta · ${formatPeriodLabel()}` : "Generišite izveštaj na zahtev"}
          action={
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
                {(["weekly", "monthly"] as Period[]).map((p) => (
                  <button
                    key={p}
                    onClick={() => handlePeriodChange(p)}
                    className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${
                      period === p ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    {p === "weekly" ? <CalendarWeek size={14} /> : <CalendarMonth size={14} />}
                    {p === "weekly" ? "Nedeljni" : "Mesečni"}
                  </button>
                ))}
              </div>
              <Button variant="primary" onClick={() => load(period)} loading={loading} icon={<Repeat size={14} />}>
                {loading ? "Učitavanje..." : "Generiši izveštaj"}
              </Button>
            </div>
          }
        />

        {!loaded && !loading && (
          <div className="card text-center py-16 text-gray-400">
            <FileText size={44} className="mx-auto mb-3 opacity-30" />
            <p className="font-medium">Kliknite "Generiši izveštaj" da vidite analizu</p>
            <p className="text-sm mt-1">Nedeljni — poslednjih 7 dana · Mesečni — poslednjih 30 dana</p>
          </div>
        )}

        {loading && (
          <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
            {[0, 1, 2].map(i => (
              <div key={i} className="card space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3 w-72" />
                <div className="grid grid-cols-3 gap-3 pt-1">
                  {[0, 1, 2].map(j => (
                    <div key={j} className="space-y-2">
                      <Skeleton className="h-3 w-20" />
                      <Skeleton className="h-6 w-12" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {loaded && !loading && (
          <>
            {totalAtRisk > 0 && (
              <div className="flex items-start gap-3 px-4 py-3.5 bg-amber-50 border border-amber-200 rounded-2xl" style={{ animation: "var(--animate-scale-in)" }}>
                <Alert size={18} className="shrink-0 mt-0.5 text-amber-500" />
                <div>
                  <p className="text-sm font-semibold text-yellow-600">
                    {totalAtRisk} {totalAtRisk === 1 ? "student je" : "studenata je"} na ivici praga ili prekoračilo dozvoljeni broj izostanaka!
                  </p>
                  <p className="text-xs text-amber-600 mt-0.5">Predmeti sa rizičnim studentima su automatski prikazani ispod.</p>
                </div>
              </div>
            )}

            {reports.length === 0 ? (
              <div className="card text-center py-12 text-gray-400"><p>Nemate predmeta za ovaj period.</p></div>
            ) : (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    onClick={() => setExpandedIds(expandedIds.size === reports.length ? new Set() : new Set(reports.map((r) => r.subjectId)))}
                    className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors">
                    {expandedIds.size === reports.length ? "Skupi sve" : "Proširi sve"}
                  </button>
                </div>
                {reports.map((r) => (
                  <SubjectReportCard key={r.subjectId} report={r} expanded={expandedIds.has(r.subjectId)} onToggle={() => toggleExpand(r.subjectId)} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
