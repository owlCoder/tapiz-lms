// Assistant analytics page - attendance charts and student details table.
import { useState, useMemo, useEffect } from "react";
import { PlanGate } from "../../../features/plan/PlanGate";
import { resolveTotalStudents } from "../../../utils/math";
import { SubjectSelector } from "../../../shared/components/ui/forms/SubjectSelector";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { usePdfActions, AnalyticsKpiRow, AnalyticsOverviewTab, PerformerTable, StudentStatsTable, WeeklyTrendChart, AttendanceHeatmapChart, type AnalyticsTab } from "../../../features/analytics";
import { downloadCsv } from "../../../features/analytics/utils/exportCsv";
import { Button, EmptyState } from "@tapizlabs/ui";
import { Subject } from "../../../shared/models/Subject";
import { useAttendanceStats, useAttendanceMatrix, useAttendanceWeeklyTrend, useAttendanceHeatmap, useSessions, TypeFilterBar } from "../../../features/attendance";
import { BarChart, Download, Eye, Table, Printer, Trophy, Compare, Grid } from "@tapizlabs/ui";
import type { SessionType } from "../../../constants/SessionTypes";
import type { AttendanceMatrix } from "../../../shared/models/AttendanceStats";
import { SkeletonAnalyticsPage } from "../../../shared/components/ui/skeleton/AnalyticsSkeleton";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { useNamespace } from "../../../i18n/useNamespace";
import {
  segmentedTabButtonClass,
  segmentedTabContainerClass,
  segmentedTabIconClass,
} from "../../../shared/components/ui/segmentedTabStyles";
import { useMySubjects } from "../../../features/subjects";

export default function AnalyticsPage() {
  const { t } = useNamespace('analytics');
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [activeTab, setActiveTab] = useState<AnalyticsTab>("overview");
  const [sessionTypeFilter, setSessionTypeFilter] = useState<SessionType | null>(null);
  const { exporting, printing, handleExportPdf, handlePrintPdf } = usePdfActions();
  const { data: subjects = [], isLoading: subjectsLoading } = useMySubjects();
  const initialSubjectLoading = subjectsLoading || (subjectId === null && subjects.length > 0);

  const INNER_TABS = [
    { key: "overview" as AnalyticsTab, label: t("tabs.overview"), icon: Eye },
    { key: "rang" as AnalyticsTab, label: t("tabs.ranking"), icon: Trophy },
    { key: "detalji" as AnalyticsTab, label: t("tabs.table"), icon: Table },
    { key: "trend" as AnalyticsTab, label: t("tabs.weeklyTrend"), icon: Compare },
    { key: "heatmap" as AnalyticsTab, label: t("tabs.heatmap"), icon: Grid },
  ];

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSessionTypeFilter(null); }, [subjectId]);

  const { data: statsRaw, isLoading: loadingStats } = useAttendanceStats(subjectId);
  const { data: matrixRaw, isLoading: loadingMatrix } = useAttendanceMatrix(subjectId);
  const { data: weeklyTrend, isLoading: loadingTrend } = useAttendanceWeeklyTrend(activeTab === "trend" ? subjectId : null);
  const { data: heatmap, isLoading: loadingHeatmap } = useAttendanceHeatmap(activeTab === "heatmap" ? subjectId : null);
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

    const sessionNumToCount = new Map<number, number>();
    for (const typedSession of typedSessions) {
      const sid = typedSession.id;
      let count = 0;
      for (const row of matrixRaw.rows) {
        if (row.sessions[sid]) count++;
      }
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
      <PlanGate feature="analytics">
      <div className="space-y-5">

        <PageHeader
          icon={<BarChart size={18} />}
          title={t("page.title")}
          subtitle={t("page.subtitle")}
          aside={(
            <SubjectSelector
              value={subjectId}
              onChange={setSubjectId}
              onSubjectChange={setSelectedSubject}
              role="assistant"
              className="w-full"
              showLoadingState={false}
            />
          )}
        />

        {initialSubjectLoading ? (
          <PageLoadingState />
        ) : !subjectId ? (
          <EmptyState glyph="attendance"
            icon={<BarChart size={24} />}
            message={t("page.empty")}
          />
        ) : null}

        {!initialSubjectLoading && subjectId && loading && <SkeletonAnalyticsPage />}

        {!initialSubjectLoading && subjectId && !loading && stats && (
          <>
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <TypeFilterBar active={sessionTypeFilter} available={availableSessionTypes} onChange={setSessionTypeFilter} />

              {statsRaw && selectedSubject ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:w-auto">
                  <Button variant="secondary" onClick={() => handleExportPdf(statsRaw, matrixRaw ?? null, selectedSubject)} loading={exporting} icon={<Download size={14} />} className="whitespace-nowrap">
                    {exporting ? t("common.generating") : t("common.exportPdf")}
                  </Button>
                  <Button variant="secondary" onClick={() => handlePrintPdf(statsRaw, matrixRaw ?? null, selectedSubject)} loading={printing} icon={<Printer size={14} />} className="whitespace-nowrap">
                    {printing ? t("common.preparing") : t("common.print")}
                  </Button>
                </div>
              ) : null}
            </div>

            <AnalyticsKpiRow stats={stats} matrix={matrix} stableEnrolledCount={stableEnrolledCount} absenceThreshold={absenceThreshold} />

            <div className={segmentedTabContainerClass}>
              {INNER_TABS.map(({ key, label, icon: Icon }) => (
                <button key={key} onClick={() => setActiveTab(key)}
                  className={segmentedTabButtonClass({ active: activeTab === key })}>
                  <span className={segmentedTabIconClass(activeTab === key)}>
                    <Icon size={14} />
                  </span>
                  {label}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <AnalyticsOverviewTab stats={stats} matrix={matrix} absenceThreshold={absenceThreshold} />
            )}

            {activeTab === "rang" && (
              <div className="animate-fade-in-up">
                <PerformerTable stats={stats} absenceThreshold={absenceThreshold} />
              </div>
            )}

            {activeTab === "detalji" && (
              <div className="animate-fade-in-up">
                <StudentStatsTable
                  subjectId={subjectId}
                  absenceThreshold={absenceThreshold}
                  totalSessions={stats.totalSessions}
                  filteredStats={sessionTypeFilter ? stats : undefined}
                />
              </div>
            )}

            {activeTab === "trend" && (
              <div className="animate-fade-in-up card">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-8 shrink-0 place-items-center rounded-md border border-primary-300/15 bg-tint-lavender text-primary-300">
                      <Compare size={16} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-txt-1">{t("charts.weeklyTrend.title")}</h3>
                      <p className="text-xs text-txt-4 mt-0.5">{t("charts.weeklyTrend.subtitle")}</p>
                    </div>
                  </div>
                  {weeklyTrend && weeklyTrend.weeks.length > 0 && (
                    <Button
                      variant="secondary"
                      onClick={() => downloadCsv(
                        `nedeljni_trend_${selectedSubject?.code ?? subjectId}.csv`,
                        [t("charts.weeklyTrend.csvWeek"), t("charts.weeklyTrend.csvSessions"), t("charts.weeklyTrend.csvAttendances"), t("charts.weeklyTrend.csvPct")],
                        weeklyTrend.weeks.map((w) => [w.weekStart, w.sessionCount, w.attendanceCount, w.avgAttendancePct]),
                      )}
                      icon={<Download size={14} />}
                      className="whitespace-nowrap"
                    >
                      {t("common.exportCsv")}
                    </Button>
                  )}
                </div>
                <div className="h-80">
                  {loadingTrend
                    ? <PageLoadingState />
                    : weeklyTrend && <WeeklyTrendChart trend={weeklyTrend} />}
                </div>
              </div>
            )}

            {activeTab === "heatmap" && (
              <div className="animate-fade-in-up card">
                <div className="flex items-start justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="grid size-8 shrink-0 place-items-center rounded-md border border-primary-300/15 bg-tint-lavender text-primary-300">
                      <Grid size={16} />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-txt-1">{t("charts.heatmap.title")}</h3>
                      <p className="text-xs text-txt-4 mt-0.5">
                        {t("charts.heatmap.subtitle", { timezone: heatmap?.timezone ?? "" })}
                      </p>
                    </div>
                  </div>
                  {heatmap && heatmap.cells.length > 0 && (
                    <Button
                      variant="secondary"
                      onClick={() => downloadCsv(
                        `mapa_termina_${selectedSubject?.code ?? subjectId}.csv`,
                        [
                          t("charts.heatmap.csvDay"),
                          t("charts.heatmap.csvHour"),
                          t("charts.heatmap.csvSessions"),
                          t("charts.heatmap.csvAttendances"),
                          t("charts.heatmap.csvRate"),
                        ],
                        heatmap.cells.map((cell) => [cell.dayOfWeek, cell.hour, cell.sessionCount, cell.attendanceCount, cell.attendanceRate]),
                      )}
                      icon={<Download size={14} />}
                      className="whitespace-nowrap"
                    >
                      {t("common.exportCsv")}
                    </Button>
                  )}
                </div>
                {/* Retention is real and visible: raw per-session rows only exist for the current
                    + previous academic year, so this grid can never be an all-time view. */}
                <p className="text-xs text-txt-4 mb-4">{t("charts.heatmap.retentionNotice")}</p>
                {loadingHeatmap
                  ? <PageLoadingState />
                  : heatmap && <AttendanceHeatmapChart heatmap={heatmap} />}
              </div>
            )}
          </>
        )}

        {!initialSubjectLoading && subjectId && !loading && !stats && sessionTypeFilter && (
          <EmptyState glyph="search"
            size="compact"
            icon={<BarChart size={22} />}
            message={t("page.emptyType")}
          />
        )}

      </div>
      </PlanGate>
  );
}
