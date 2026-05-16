// Tab content rendering weekly and monthly attendance report cards.
import { useState, useCallback, useMemo } from "react";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { SubjectReportCard } from "../report/SubjectReportCard";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { SubjectReport } from "../../../../shared/models/SubjectReport";
import { reportService } from "../../../../services/reportService";
import { Alert, CalendarWeek, CalendarMonth, Repeat, FileText } from "../../../../shared/components/icons";
import { SessionType, ALL_SESSION_TYPES, TYPE_COLORS, TYPE_ACTIVE_COLORS } from "../../../../constants/SessionTypes";

type Period = "weekly" | "monthly";

export function ReportsTab() {
  const [period, setPeriod] = useState<Period>("weekly");
  const [reports, setReports] = useState<SubjectReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);

  const load = useCallback(async (p: Period) => {
    setLoading(true);
    setLoaded(false);
    setReports([]);
    setExpandedIds(new Set());
    setSessionTypeFilter(null);
    try {
      const res = p === "weekly" ? await reportService.getWeekly() : await reportService.getMonthly();
      setReports(res.data.reports);
      const riskIds = new Set(res.data.reports.filter((r) => r.studentsAtRisk.length > 0).map((r) => r.subjectId));
      setExpandedIds(riskIds.size > 0 ? riskIds : new Set(res.data.reports.slice(0, 1).map((r) => r.subjectId)));
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, []);

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    load(p);
  };

  const toggleExpand = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Collect all session types that appear across all reports
  const availableSessionTypes = useMemo(() => {
    const types = new Set<SessionType>();
    reports.forEach((r) =>
      r.sessionAttendance.forEach((s) => {
        if (s.sessionType) types.add(s.sessionType as SessionType);
      })
    );
    return types;
  }, [reports]);

  // Filter reports and their sessionAttendance by the selected session type
  const filteredReports = useMemo(() => {
    if (!sessionTypeFilter) return reports;
    return reports
      .map((r) => ({
        ...r,
        sessionAttendance: r.sessionAttendance.filter(
          (s) => s.sessionType === sessionTypeFilter
        ),
        lowestSessions: r.lowestSessions, // keep as-is; filtered display handled in card
      }))
      .filter((r) => r.sessionAttendance.length > 0);
  }, [reports, sessionTypeFilter]);

  const totalAtRisk = filteredReports.reduce((s, r) => s + r.studentsAtRisk.length, 0);

  if (!loaded && !loading) {
    return (
      <div className="card text-center py-16 text-gray-400">
        <FileText size={44} className="mx-auto mb-3 opacity-30" />
        <p className="font-medium">Kliknite "Generisanje izveštaja" da vidite analizu</p>
        <p className="text-sm mt-1">Nedeljni — poslednjih 7 dana · Mesecni — poslednjih 30 dana</p>
        <div className="mt-6">
          <Button variant="primary" onClick={() => load(period)} icon={<Repeat size={14} />}>
            Generisanje izveštaja
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="card space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3 w-72" />
            <div className="grid grid-cols-3 gap-3 pt-1">
              {[0, 1, 2].map((j) => (
                <div key={j} className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-6 w-12" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl">
          {(["weekly", "monthly"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => handlePeriodChange(p)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all flex items-center gap-1.5 ${period === p ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                }`}
            >
              {p === "weekly" ? <CalendarWeek size={14} /> : <CalendarMonth size={14} />}
              {p === "weekly" ? "Nedeljni" : "Mesecni"}
            </button>
          ))}
        </div>
        <Button variant="primary" onClick={() => load(period)} loading={loading} icon={<Repeat size={14} />}>
          {loading ? "Ucitavanje..." : "Osvežavanje izveštaja"}
        </Button>
      </div>

      {/* Session type filter – only shown when there are multiple types */}
      {availableSessionTypes.size > 1 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-gray-400 font-medium shrink-0">Tip termina:</span>
          <button
            onClick={() => setSessionTypeFilter(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              sessionTypeFilter === null
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Svi vidovi
          </button>
          {ALL_SESSION_TYPES.filter((t) => availableSessionTypes.has(t)).map((t) => {
            const isActive = sessionTypeFilter === t;
            const cls = isActive
              ? TYPE_ACTIVE_COLORS[t] ?? "bg-gray-200 text-gray-800 ring-1 ring-gray-400"
              : (TYPE_COLORS[t] ?? "bg-gray-100 text-gray-600") + " opacity-70 hover:opacity-100";
            return (
              <button
                key={t}
                onClick={() => setSessionTypeFilter(isActive ? null : t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${cls}`}
              >
                {t}
              </button>
            );
          })}
        </div>
      )}

      {totalAtRisk > 0 && (
        <div className="flex items-start gap-3 px-4 py-3.5 bg-primary-100 border border-primary-700  rounded-2xl">
          <Alert size={18} className="shrink-0 mt-0.5 text-primary-600" />
          <div>
            <p className="text-sm font-semibold text-primary-800">
              {totalAtRisk} {totalAtRisk === 1 ? "student je" : "studenata je"} na ivici praga ili prekoracilo dozvoljeni broj izostanaka!
            </p>
            <p className="text-xs text-primary-600 mt-0.5">Predmeti sa rizicnim studentima su automatski prikazani ispod.</p>
          </div>
        </div>
      )}

      {filteredReports.length === 0 ? (
        <div className="card text-center py-12 text-gray-400">
          <p>
            {sessionTypeFilter
              ? `Nema podataka za tip termina „${sessionTypeFilter}".`
              : "Nemate predmeta za ovaj period."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            {sessionTypeFilter && (
              <span className="text-xs text-gray-400">
                {filteredReports.length} {filteredReports.length === 1 ? "predmet" : "predmeta"} za „{sessionTypeFilter}"
              </span>
            )}
            <button
              onClick={() =>
                setExpandedIds(expandedIds.size === filteredReports.length ? new Set() : new Set(filteredReports.map((r) => r.subjectId)))
              }
              className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors ml-auto"
            >
              {expandedIds.size === filteredReports.length ? "Skupi sve" : "Proširi sve"}
            </button>
          </div>
          {filteredReports.map((r) => (
            <SubjectReportCard
              key={r.subjectId}
              report={r}
              expanded={expandedIds.has(r.subjectId)}
              onToggle={() => toggleExpand(r.subjectId)}
              activeSessionType={sessionTypeFilter}
            />
          ))}
        </div>
      )}
    </div>
  );
}
