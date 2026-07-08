import { useTranslation } from "react-i18next";
import Layout from "../../shared/components/layout/UILayout";
import { PageHeader } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";
import { Mail } from "@tapizlabs/ui";
import { MailWorkspace } from "../../features/mail";
import { PlanGate } from "../../features/plan/PlanGate";

export default function MailPage() {
  const { t } = useTranslation("mail");

  return (
    <Layout wide>
      <PlanGate feature="mail">
        <div className="flex w-full flex-col gap-6 py-6">
          <div className="flex flex-col gap-3">
            <PageHeader title={t("page.title")} subtitle={t("page.subtitle")} icon={<Mail size={20} />} />
            <InfoBanner text={t("page.info")} />
          </div>
          <section>
            <MailWorkspace />
          </section>
        </div>
      </PlanGate>
    </Layout>
  );
}
