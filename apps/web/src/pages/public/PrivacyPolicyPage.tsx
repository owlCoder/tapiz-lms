import { useNamespace } from "../../i18n/useNamespace";
import { LegalPageScaffold, type LegalSection } from "./LegalPageScaffold";

export default function PrivacyPolicyPage() {
  const { t } = useNamespace("landing");
  const sections = t("footer.privacySections", { returnObjects: true }) as LegalSection[];

  return (
    <LegalPageScaffold
      canonical="/privacy-policy"
      title={t("footer.privacyTitle")}
      intro={t("footer.legalIntro")}
      sections={sections}
      lastUpdated={t("footer.lastUpdated")}
      backLabel={t("footer.backToLanding")}
    />
  );
}
