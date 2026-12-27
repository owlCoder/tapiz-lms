import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Home } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LmsMark } from "./LmsMark";
import { PublicFooter } from "./PublicFooter";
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

      <div className="share__body">{children}</div>

      <PublicFooter className="share__foot" />
    </div>
  );
}
