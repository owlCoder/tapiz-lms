// Assistant page for periodic attendance reports across all subjects.
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { ReportsTab } from "../../../features/analytics/components/report/ReportsTab";
import { FileText, Info } from "../../../shared/components/icons";
import { PlanGate } from "../../../features/plan/PlanGate";
import { useNamespace } from "../../../i18n/useNamespace";

export default function ReportsPage() {
  const { t } = useNamespace('analytics');

  return (
    <Layout wide>
      <PlanGate feature="analytics">
      <div className="space-y-5">
        <PageHeader
          icon={<FileText size={18} className="text-primary-600 mt-1" />}
          title={t("reportsPage.title")}
          subtitle={t("reportsPage.subtitle")}
        />

        <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl bg-primary-50 border border-primary-100 text-xs text-primary-700 dark:bg-primary-950 dark:border-primary-900 dark:text-primary-300">
          <Info size={14} className="shrink-0 mt-0.5" />
          <p>{t("reportsPage.info")}</p>
        </div>

        <ReportsTab />
      </div>
      </PlanGate>
    </Layout>
  );
}
