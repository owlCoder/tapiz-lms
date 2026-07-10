// Assistant page for periodic attendance reports across all subjects.
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { ReportsTab } from "../../../features/analytics";
import { FileText } from "@tapizlabs/ui";
import { PlanGate } from "../../../features/plan/PlanGate";
import { useNamespace } from "../../../i18n/useNamespace";
import { InfoBanner } from "@tapizlabs/ui";

export default function ReportsPage() {
  const { t } = useNamespace('analytics');

  return (
    <Layout wide>
      <PlanGate feature="analytics">
      <div className="space-y-5">
        <PageHeader
          icon={<FileText size={18} className="text-primary-300 mt-1" />}
          title={t("reportsPage.title")}
          subtitle={t("reportsPage.subtitle")}
        />

        <InfoBanner text={t("reportsPage.info")} />

        <ReportsTab />
      </div>
      </PlanGate>
    </Layout>
  );
}



