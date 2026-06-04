import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";
import { AssistantOfficeHoursPanel } from "../../../features/officeHours";
import * as Icon from "@tapizlabs/ui";

export default function OfficeHoursPage() {
  const { t } = useTranslation("subjects");

  return (
    <Layout wide>
      <div className="flex w-full flex-col gap-6 py-6">
        <div className="flex flex-col gap-3">
          <PageHeader
            title={t("officeHoursPage.title")}
            subtitle={t("officeHoursPage.subtitle")}
            icon={<Icon.OfficeHours size={20} />}
          />
          <InfoBanner text={t("officeHoursPage.info")} />
        </div>
        <section>
          <AssistantOfficeHoursPanel />
        </section>
      </div>
    </Layout>
  );
}


