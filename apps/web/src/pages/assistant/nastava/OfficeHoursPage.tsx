import { useTranslation } from "react-i18next";
import Layout from "../../../shared/components/layout/UILayout";
import { PageHeader } from "../../../shared/components/shared/PageHeader";
import { InfoBanner } from "../../../shared/components/shared/InfoBanner";
import { AssistantOfficeHoursPanel } from "../../../features/officeHours";
import * as Icon from "../../../shared/components/icons";

export default function OfficeHoursPage() {
  const { t } = useTranslation("subjects");

  return (
    <Layout>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-2 py-6">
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
