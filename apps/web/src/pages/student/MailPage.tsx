import { useTranslation } from "react-i18next";
import { InfoBanner, Mail, PageHeader } from "@tapizlabs/ui";
import { MailWorkspace } from "../../features/mail";
import { PlanGate } from "../../features/plan/PlanGate";

export default function MailPage() {
  const { t } = useTranslation("mail");

  return (
      <PlanGate feature="mail" header={{ icon: <Mail size={21} />, title: t("page.title"), subtitle: t("page.subtitle") }}>
        <div className="w-full space-y-5">
          <PageHeader
            icon={<Mail size={21} />}
            title={t("page.title")}
            subtitle={t("page.subtitle")}
            aside={<InfoBanner text={t("page.info")} />}
          />
          <section aria-label={t("page.title")}>
            <MailWorkspace />
          </section>
        </div>
      </PlanGate>
  );
}
