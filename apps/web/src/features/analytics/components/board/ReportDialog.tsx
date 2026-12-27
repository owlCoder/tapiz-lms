import { startSpan } from "@tapizlabs/telemetry";
import { BaseModal, Button, EmptyState, FileText, FormError, Repeat } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useMonthlyReport, useWeeklyReport } from "../../hooks/useReportQueries";
import { ReportSubject } from "./ReportSubject";

export type ReportPeriod = "weekly" | "monthly";

/** The weekly or monthly summary of every subject, built when it is opened. */
export function ReportDialog({ period, onClose }: { period: ReportPeriod; onClose: () => void }) {
  const { t } = useNamespace("analytics");
  const weekly = useWeeklyReport(period === "weekly");
  const monthly = useMonthlyReport(period === "monthly");
  const query = period === "weekly" ? weekly : monthly;
  const reports = query.data?.reports ?? [];

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      title={t(period === "weekly" ? "board.weeklyReport" : "board.monthlyReport")}
      subtitle={t(period === "weekly" ? "board.lastWeek" : "board.lastMonth")}
      icon={<FileText size={18} />}
      footer={<Button variant="secondary" icon={<Repeat size={14} />} loading={query.isFetching} onClick={() => { void startSpan(`analytics-report:${period}`, () => query.refetch()); }}>{t("reports.refresh")}</Button>}
    >
      {query.isError ? <FormError message={t("reportsLoadError")} />
        : query.isPending ? <PageLoadingState />
        : reports.length === 0 ? <EmptyState size="compact" surface={false} icon={<FileText size={20} />} title={t("reports.emptyPeriod")} />
        : <div className="space-y-3">{reports.map((report) => <ReportSubject key={report.subjectId} report={report} />)}</div>}
    </BaseModal>
  );
}
