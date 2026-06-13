import { useNamespace } from "../../i18n/useNamespace";
import { LegalPageScaffold, type LegalSection } from "./LegalPageScaffold";

export default function TermsOfServicePage() {
  const { t } = useNamespace("landing");
  const sections = t("footer.termsSections", { returnObjects: true }) as LegalSection[];

  return (
    <LegalPageScaffold
      canonical="/terms-of-service"
      title={t("footer.termsTitle")}
      intro={t("footer.legalIntro")}
      sections={sections}
      lastUpdated={t("footer.lastUpdated")}
      backLabel={t("footer.backToLanding")}
      labels={{
        status: t("footer.links.statusPage"),
        privacy: t("footer.privacy"),
        terms: t("footer.terms"),
        changelog: t("footer.links.changelog"),
      }}
    />
  );
}
