import { Fragment } from "react";
import { useNamespace } from "../../../../../i18n/useNamespace";
import { LegalDialog } from "./LegalDialog";
import type { LegalDocumentProps, LegalSection } from "./types";

function LegalSections({ sections }: { sections: LegalSection[] }) {
  return (
    <>
      {sections.map((section) => (
        <Fragment key={section.title}>
          <h3 className="font-bold text-txt-1">{section.title}</h3>
          <p>{section.text}</p>
        </Fragment>
      ))}
    </>
  );
}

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

export function TermsOfService({ onClose }: LegalDocumentProps) {
  const { t } = useNamespace("landing");
  const sections = t("footer.termsSections", { returnObjects: true }) as LegalSection[];

  return (
    <LegalDialog title={t("footer.termsTitle")} onClose={onClose}>
      <p className="text-xs font-mono text-txt-4">{t("footer.lastUpdated")}</p>
      <LegalSections sections={sections} />
    </LegalDialog>
  );
}
