import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { FileText, Home, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LmsMark } from "./LmsMark";
import { PoweredBy } from "./PoweredBy";
import { WeekStrip } from "./WeekStrip";
import "./public-shell.css";

/** Frame of the pages opened from a shared link: materials, forms and flashcard sets. */
export function PublicPageShell({ children }: { children: ReactNode }) {
  const { t } = useNamespace("misc");

  return (
    <div className="share">
      <header className="share__bar">
        <Link to="/about" className="share__brand">
          <LmsMark size={32} />
          Tapiz LMS
        </Link>
        <LanguageSwitcher variant="full" />
        <Link to="/" className="share__home">
          <Home size={16} aria-hidden="true" />
          <span>{t("publicShell.about")}</span>
        </Link>
      </header>
      <WeekStrip />

      <div className="share__body">{children}</div>

      <footer className="share__foot">
        <PoweredBy />
        <Link to="/privacy-policy">
          <Shield size={14} aria-hidden="true" />
          {t("publicShell.privacy")}
        </Link>
        <Link to="/terms-of-service">
          <FileText size={14} aria-hidden="true" />
          {t("publicShell.terms")}
        </Link>
      </footer>
    </div>
  );
}
