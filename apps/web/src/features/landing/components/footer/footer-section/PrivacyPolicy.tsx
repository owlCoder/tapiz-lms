import { useNamespace } from "../../../../../i18n/useNamespace";
import { LegalDialog } from "./LegalDialog";
import { LegalSections } from "./LegalSections";
import type { LegalDocumentProps, LegalSection } from "./types";

export function PrivacyPolicy({ onClose }: LegalDocumentProps) {
  const { t } = useNamespace("landing");
  const sections = t("footer.privacySections", { returnObjects: true }) as LegalSection[];

  return (
    <LegalDialog title={t("footer.privacyTitle")} onClose={onClose}>
      <p className="text-xs font-mono text-txt-4">{t("footer.lastUpdated")}</p>
      <LegalSections sections={sections} />
    </LegalDialog>
  );
}
