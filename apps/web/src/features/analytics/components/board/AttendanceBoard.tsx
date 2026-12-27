import { useMemo, useState } from "react";
import { ActionMenu, BarChart, Compare, Download, EmptyState, FileText, Grid, Panel, Printer, Select, Users } from "@tapizlabs/ui";
import { TypeFilterBar, useAttendanceHeatmap } from "../../../attendance";
import { useMySubjects } from "../../../subjects";
import type { SessionType } from "../../../../constants/SessionTypes";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ScreenTitle } from "../../../../shared/components/ui/ScreenTitle";
import { StatTiles } from "../../../../shared/components/ui/StatTiles";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import type { Subject } from "../../../../shared/models/Subject";
import { usePdfActions } from "../../hooks/usePdfActions";
import { ReportDialog, type ReportPeriod } from "./ReportDialog";
import { SessionRateChart } from "./SessionRateChart";
import { SlotRates } from "./SlotRates";
import { SpreadChart } from "./SpreadChart";
import { StudentRanking } from "./StudentRanking";
import { useSubjectFigures } from "./useSubjectFigures";

/** Everything about how one subject is attended, on one screen; a second subject can be laid over it. */
export function AttendanceBoard({ subject }: { subject: Subject }) {
  const { t } = useNamespace("analytics");
  const [type, setType] = useState<SessionType | null>(null);
  const [otherId, setOtherId] = useState<number | null>(null);
  const [report, setReport] = useState<ReportPeriod | null>(null);
  const { data: subjects = [] } = useMySubjects();
  const others = subjects.filter((entry) => entry.id !== subject.id);
  const compared = others.find((entry) => entry.id === otherId) ?? null;
  const own = useSubjectFigures(subject, type);
  const second = useSubjectFigures(compared, type);
  const heatmap = useAttendanceHeatmap(subject.id);
  const { exporting, printing, handleExportPdf, handlePrintPdf } = usePdfActions();
  const available = useMemo(() => new Set(own.sessions.map((session) => session.sessionType as SessionType)), [own.sessions]);

  const figures = own.figures;
  const versus = compared ? second.figures : null;
  const full = own.stats;
  const against = (value: string | number | undefined) => (versus && compared ? t("board.versus", { code: compared.code, value }) : undefined);

  return (
    <>
      <ScreenTitle title={t("page.title")} subtitle={subject.name}>
        <div className="flex flex-wrap items-center gap-2">
          {others.length > 0 && (
            <label className="flex items-center gap-2">
              <span className="sr-only">{t("board.compareWith")}</span>
              <Select className="w-56" value={compared?.id ?? ""} onChange={(event) => setOtherId(event.target.value ? Number(event.target.value) : null)}>
                <option value="">{t("board.compareNone")}</option>
                {others.map((entry) => <option key={entry.id} value={entry.id}>{t("board.compareOption", { name: entry.name, year: entry.academicYear })}</option>)}
              </Select>
            </label>
          )}
          <ActionMenu
            label={t("board.export")}
            icon={<Download size={15} />}
            buttonVariant="secondary"
            items={[
              { key: "pdf", label: t("common.exportPdf"), icon: <Download size={15} />, disabled: !full, loading: exporting, onSelect: () => { if (full) void handleExportPdf(full, own.matrix, subject); } },
              { key: "print", label: t("common.print"), icon: <Printer size={15} />, disabled: !full, loading: printing, onSelect: () => { if (full) void handlePrintPdf(full, own.matrix, subject); } },
              { key: "weekly", label: t("board.weeklyReport"), icon: <FileText size={15} />, onSelect: () => setReport("weekly") },
              { key: "monthly", label: t("board.monthlyReport"), icon: <FileText size={15} />, onSelect: () => setReport("monthly") },
            ]}
          />
        </div>
      </ScreenTitle>

      {own.loading ? <PageLoadingState /> : (
        <>
          <TypeFilterBar active={type} available={available} onChange={setType} />
          {!figures || figures.sessions === 0 ? (
            <EmptyState size="large" icon={<BarChart />} title={t(type ? "page.emptyType" : "charts.trend.noData")} description={type ? undefined : t("charts.trend.noDataDescription")} />
          ) : (
            <>
              <StatTiles
                items={[
                  { label: t("kpi.enrolledStudents"), value: figures.enrolled, hint: against(versus?.enrolled) },
                  { label: t("kpi.sessionCount"), value: figures.sessions, hint: against(versus?.sessions) },
                  { label: t("kpi.avgAttendance"), value: `${figures.average}%`, hint: against(`${versus?.average}%`) ?? `${figures.marks} ${t("kpi.total")}` },
                  { label: t("kpi.inNorm", { threshold: own.threshold }), value: figures.inNorm, hint: against(versus?.inNorm) ?? t("kpi.outOf", { count: figures.students.length }), tone: figures.inNorm === figures.students.length ? "good" : "warn" },
                ]}
              />
              <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_24rem]">
                <div className="grid min-w-0 gap-3">
                  <Panel title={t("board.perSession")} icon={<Compare size={16} />}>
                    <div data-help="chart" className="h-56 border-t border-(--tapiz-card-border) px-3 py-3 lg:h-[calc((100dvh-27rem)/2)] lg:min-h-48">
                      <SessionRateChart own={{ name: subject.code, figures }} other={versus && compared ? { name: compared.code, figures: versus } : null} />
                    </div>
                  </Panel>
                  <div className="grid min-w-0 gap-3 md:grid-cols-2">
                    <Panel title={t("board.spread")} icon={<Users size={16} />}>
                      <div className="h-48 border-t border-(--tapiz-card-border) px-3 py-3 lg:h-[calc((100dvh-27rem)/2)] lg:min-h-48">
                        <SpreadChart own={{ name: subject.code, figures }} other={versus && compared ? { name: compared.code, figures: versus } : null} />
                      </div>
                    </Panel>
                    <Panel title={t("board.byHour")} icon={<Grid size={16} />}>
                      <div className="overflow-auto border-t border-(--tapiz-card-border) px-3 py-3 lg:h-[calc((100dvh-27rem)/2)] lg:min-h-48">
                        {heatmap.isLoading ? <PageLoadingState /> : heatmap.data && <SlotRates heatmap={heatmap.data} />}
                      </div>
                    </Panel>
                  </div>
                </div>
                <StudentRanking students={figures.students} sessions={figures.sessions} />
              </div>
            </>
          )}
        </>
      )}

      {report && <ReportDialog period={report} onClose={() => setReport(null)} />}
    </>
  );
}
