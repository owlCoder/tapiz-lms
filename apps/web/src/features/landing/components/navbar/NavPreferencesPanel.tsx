import { Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { Accessibility, Activity, ChevronRight, Languages, Spinner } from "@tapizlabs/ui";
import { AccountAccentRow } from "../../../../shared/components/layout/shell/AccountAccentRow";
import { AccountLanguages } from "../../../../shared/components/layout/shell/AccountLanguages";
import { AccountRow } from "../../../../shared/components/layout/shell/AccountRow";
import { AccountSubView } from "../../../../shared/components/layout/shell/AccountSubView";
import { AccountThemeRow } from "../../../../shared/components/layout/shell/AccountThemeRow";
import { LanguageFlag } from "../../../../shared/components/layout/shell/LanguageFlag";
import { LANGUAGES } from "../../../../shared/components/layout/shell/languages";
import { AccessibilityControls } from "../../../../shared/components/shared/AccessibilityControls";
import { useLanguage } from "../../../../shared/hooks/useLanguage";
import { useNamespace } from "../../../../i18n/useNamespace";
import "../../../../shared/components/layout/shell/account.css";

/** Theme, accent, language, accessibility and the system status, laid out like the account popup. */
export function NavPreferencesPanel({ onNavigate }: { onNavigate: () => void }) {
  const { t } = useNamespace(["landing", "common"]);
  const { language } = useLanguage();
  const [view, setView] = useState<"main" | "language" | "accessibility">("main");
  const chevron = <ChevronRight size={15} />;
  const back = () => setView("main");

  if (view === "language") {
    return <AccountSubView title={t("common:language.label")} onBack={back}><AccountLanguages onPicked={back} /></AccountSubView>;
  }
  if (view === "accessibility") {
    return (
      <AccountSubView title={t("navbar.accessibility")} onBack={back}>
        <div className="site-preferences-panel">
          <Suspense fallback={<Spinner />}>
            <AccessibilityControls />
          </Suspense>
        </div>
      </AccountSubView>
    );
  }

  return (
    <>
      <div className="app-account-section">
        <AccountThemeRow />
        <AccountAccentRow />
        <AccountRow
          icon={<Languages size={16} />}
          label={t("common:language.label")}
          end={<><LanguageFlag language={language} />{LANGUAGES.find((entry) => entry.id === language)?.name}{chevron}</>}
          onClick={() => setView("language")}
        />
        <AccountRow icon={<Accessibility size={16} />} label={t("navbar.accessibility")} end={chevron} onClick={() => setView("accessibility")} />
      </div>
      <div className="app-account-section">
        <Link to="/status" className="app-account-row" onClick={onNavigate}>
          <span className="app-nav-icon" aria-hidden="true"><Activity size={16} /></span>
          <span className="truncate">{t("navbar.status")}</span>
        </Link>
      </div>
    </>
  );
}
