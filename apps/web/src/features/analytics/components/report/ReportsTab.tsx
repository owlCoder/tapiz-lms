// Tab content rendering weekly and monthly attendance report cards.
import { useState, useCallback, useMemo } from "react";
import { Button } from "@tapizlabs/ui";
import { SubjectReportCard } from "../report/SubjectReportCard";
import { Skeleton } from "@tapizlabs/ui";
import { SubjectReport } from "../../../../shared/models/SubjectReport";
import { reportService } from "@tapizlabs/sdk/reports";
import { Info, CalendarWeek, CalendarMonth, Repeat, FileText, FormError } from "@tapizlabs/ui";
import { SessionType, ALL_SESSION_TYPES, TYPE_COLORS, TYPE_ACTIVE_COLORS } from "../../../../constants/SessionTypes";
import { useNamespace } from "../../../../i18n/useNamespace";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../../shared/components/ui/segmentedTabStyles";

type Period = "weekly" | "monthly";

export function ReportsTab() {
  const { t } = useNamespace('analytics');
  const [period, setPeriod] = useState<Period>("weekly");
  const [reports, setReports] = useState<SubjectReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);

  const load = useCallback(async (p: Period) => {
    setLoading(true);
    setLoaded(false);
    setError(false);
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
      setError(true);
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

  const availableSessionTypes = useMemo(() => {
    const types = new Set<SessionType>();
    reports.forEach((r) =>
      r.sessionAttendance.forEach((s) => {
        if (s.sessionType) types.add(s.sessionType as SessionType);
      })
    );
    return types;
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (!sessionTypeFilter) return reports;
    return reports
      .map((r) => ({
        ...r,
        sessionAttendance: r.sessionAttendance.filter((s) => s.sessionType === sessionTypeFilter),
        lowestSessions: r.lowestSessions,
      }))
      .filter((r) => r.sessionAttendance.length > 0);
  }, [reports, sessionTypeFilter]);

  const totalAtRisk = filteredReports.reduce((s, r) => s + r.studentsAtRisk.length, 0);

  if (!loaded && !loading) {
    return (
      <div className="card text-center py-16 text-txt-3">
        <FileText size={44} className="mx-auto mb-3 opacity-30" />
        <p className="font-medium">{t("reports.hint")}</p>
        <p className="text-sm mt-1">{t("reports.hintSub")}</p>
        <div className="mt-6">
          <Button variant="primary" onClick={() => load(period)} icon={<Repeat size={14} />}>
            {t("reports.generate")}
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-in-up">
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
        <div className={segmentedTabContainerClass}>
          {(["weekly", "monthly"] as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => handlePeriodChange(p)}
              className={segmentedTabButtonClass({ active: period === p })}
            >
              <span className={segmentedTabIconClass(period === p)}>
                {p === "weekly" ? <CalendarWeek size={14} /> : <CalendarMonth size={14} />}
              </span>
              {p === "weekly" ? t("reports.weekly") : t("reports.monthly")}
            </button>
          ))}
        </div>
        <Button variant="primary" onClick={() => load(period)} loading={loading} icon={<Repeat size={14} />}>
          {loading ? t("reports.loading") : t("reports.refresh")}
        </Button>
      </div>

      {availableSessionTypes.size > 1 && (
        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-txt-3 font-medium shrink-0">{t("reports.sessionType")}</span>
          <button
            onClick={() => setSessionTypeFilter(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${sessionTypeFilter === null ? "bg-ink-400 text-txt-1" : "bg-ink-100 text-txt-2 hover:bg-ink-200"}`}
          >
            {t("reports.allTypes")}
          </button>
          {ALL_SESSION_TYPES.filter((tt) => availableSessionTypes.has(tt)).map((tt) => {
            const isActive = sessionTypeFilter === tt;
            const cls = isActive
              ? TYPE_ACTIVE_COLORS[tt] ?? "bg-ink-200 text-txt-1 ring-1 ring-border"
              : (TYPE_COLORS[tt] ?? "bg-ink-100 text-txt-2") + " opacity-70 hover:opacity-100";
            return (
              <button key={tt} onClick={() => setSessionTypeFilter(isActive ? null : tt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${cls}`}
              >
                {tt}
              </button>
            );
          })}
        </div>
      )}

      {totalAtRisk > 0 && (
        <div className="flex items-start gap-3 px-4 py-3.5 bg-primary-100 border border-primary-700 rounded-2xl">
          <Info size={18} className="shrink-0 mt-0.5 text-primary-600" />
          <div>
            <p className="text-sm font-semibold text-primary-800">
              {t("reports.atRiskAlert", { count: totalAtRisk })}
            </p>
            <p className="text-xs text-primary-600 mt-0.5">{t("reports.atRiskSub")}</p>
          </div>
        </div>
      )}

      {error && <FormError message={t("reportsLoadError")} />}

      {filteredReports.length === 0 ? (
        <div className="card text-center py-12 text-txt-3">
          <p>
            {sessionTypeFilter
              ? t("reports.emptyType", { type: sessionTypeFilter })
              : t("reports.emptyPeriod")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            {sessionTypeFilter && (
              <span className="text-xs text-txt-3">
                {t("reports.countType", { count: filteredReports.length, type: sessionTypeFilter })}
              </span>
            )}
            <button
              onClick={() =>
                setExpandedIds(expandedIds.size === filteredReports.length ? new Set() : new Set(filteredReports.map((r) => r.subjectId)))
              }
              className="text-xs text-primary-600 hover:text-primary-800 font-medium transition-colors ml-auto"
            >
              {expandedIds.size === filteredReports.length ? t("reports.collapseAll") : t("reports.expandAll")}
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


