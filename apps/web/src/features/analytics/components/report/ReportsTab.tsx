// Tab content rendering weekly and monthly attendance report cards.
import { useState, useCallback, useMemo } from "react";
import { Button } from "@tapizlabs/ui";
import { SubjectReportCard } from "../report/SubjectReportCard";
import { SubjectReport } from "../../../../shared/models/SubjectReport";
import { startSpan } from "@tapizlabs/telemetry";
import { CalendarWeek, CalendarMonth, Repeat, FileText, FormError, InfoBanner, EmptyState } from "@tapizlabs/ui";
import { SessionType, ALL_SESSION_TYPES, TYPE_COLORS, TYPE_ACTIVE_COLORS } from "../../../../constants/SessionTypes";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useWeeklyReport, useMonthlyReport } from "../../hooks/useReportQueries";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../../shared/components/ui/segmentedTabStyles";

type Period = "weekly" | "monthly";

export function ReportsTab() {
  const { t } = useNamespace('analytics');
  const [period, setPeriod] = useState<Period>("weekly");
  /*
   * Reports are generated on demand rather than on mount, so this gates the
   * queries. Once true it stays true: switching period then reads that period's
   * cache instead of re-running the request, and leaving the tab and coming back
   * keeps showing the result rather than dropping to the prompt again.
   */
  const [requested, setRequested] = useState(false);
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  /*
   * Divergence from the default expansion, not the open set itself: `collapsed`
   * are subjects the user closed, `opened` are ones they opened by hand. Storing
   * the delta means a refetch that changes which subjects are at risk still gets
   * sensible defaults, without discarding what the user has toggled.
   */
  const [collapsedIds, setCollapsedIds] = useState<Set<number>>(new Set());
  const [openedIds, setOpenedIds] = useState<Set<number>>(new Set());

  const weekly = useWeeklyReport(requested && period === "weekly");
  const monthly = useMonthlyReport(requested && period === "monthly");
  const active = period === "weekly" ? weekly : monthly;

  const reports = useMemo<SubjectReport[]>(() => active.data?.reports ?? [], [active.data]);
  /*
   * Only a wait with nothing to show takes over the tab. A refetch over existing
   * data keeps the report on screen and puts the spinner in the refresh button,
   * so pressing it does not blank out the numbers being compared.
   */
  const loading = active.isPending && active.isFetching;
  const refreshing = active.isFetching;
  const error = active.isError;
  const loaded = requested && active.isSuccess;

  /*
   * Subjects with at-risk students open by default, falling back to the first
   * subject, then adjusted by whatever the user has toggled since.
   */
  const expandedIds = useMemo(() => {
    const riskIds = new Set(reports.filter((r) => r.studentsAtRisk.length > 0).map((r) => r.subjectId));
    const base = riskIds.size > 0 ? riskIds : new Set(reports.slice(0, 1).map((r) => r.subjectId));
    return new Set(
      reports
        .map((r) => r.subjectId)
        .filter((id) => (openedIds.has(id) || base.has(id)) && !collapsedIds.has(id)),
    );
  }, [reports, collapsedIds, openedIds]);

  const load = useCallback(() => {
    setSessionTypeFilter(null);
    setCollapsedIds(new Set());
    setOpenedIds(new Set());
    if (!requested) {
      setRequested(true);
      return;
    }
    // Already generated once: the button is an explicit "give me fresh numbers".
    void startSpan(`analytics-report:${period}`, () => active.refetch());
  }, [requested, period, active]);

  const handlePeriodChange = (p: Period) => {
    setPeriod(p);
    setSessionTypeFilter(null);
    setCollapsedIds(new Set());
    setOpenedIds(new Set());
  };

  const toggleExpand = (id: number) => {
    const isOpen = expandedIds.has(id);
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (isOpen) next.add(id);
      else next.delete(id);
      return next;
    });
    setOpenedIds((prev) => {
      const next = new Set(prev);
      if (isOpen) next.delete(id);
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
      <EmptyState glyph="documents"
        icon={<FileText size={24} />}
        title={t("reports.hint")}
        description={t("reports.hintSub")}
        action={(
          <Button variant="primary" onClick={load} icon={<Repeat size={14} />}>
            {t("reports.generate")}
          </Button>
        )}
      />
    );
  }

  if (loading) {
    return (
      <PageLoadingState />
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
        <Button variant="primary" onClick={load} loading={refreshing} icon={<Repeat size={14} />}>
          {refreshing ? t("reports.loading") : t("reports.refresh")}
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
        <InfoBanner
          title={t("reports.atRiskAlert", { count: totalAtRisk })}
          description={t("reports.atRiskSub")}
        />
      )}

      {error && <FormError message={t("reportsLoadError")} />}

      {filteredReports.length === 0 ? (
        <EmptyState glyph="search"
          size="compact"
          icon={<FileText size={22} />}
          message={sessionTypeFilter
            ? t("reports.emptyType", { type: sessionTypeFilter })
            : t("reports.emptyPeriod")}
        />
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            {sessionTypeFilter && (
              <span className="text-xs text-txt-3">
                {t("reports.countType", { count: filteredReports.length, type: sessionTypeFilter })}
              </span>
            )}
            <button
              onClick={() => {
                const allOpen = expandedIds.size === filteredReports.length;
                const ids = filteredReports.map((r) => r.subjectId);
                setCollapsedIds(allOpen ? new Set(ids) : new Set());
                setOpenedIds(allOpen ? new Set() : new Set(ids));
              }}
              className="text-xs text-primary-300 hover:text-primary-400 font-medium transition-colors ml-auto"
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
