import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Globe, Mail } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { BRAND } from "../../../../config/brand";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { LmsMark } from "../../../../shared/components/ui/LmsMark";
import { PoweredBy } from "../../../../shared/components/ui/PoweredBy";
import { SemesterAside } from "./SemesterAside";
import "./auth-layout.css";

interface AuthLayoutProps {
  children: ReactNode;
  /** Replaces the example semester, e.g. with the steps of the registration. */
  aside?: ReactNode;
  /** A wider form column, for forms with fields side by side. */
  wide?: boolean;
}

/** Frame of sign-in, registration and password pages: the form, and a lime panel beside it. */
export function AuthLayout({ children, aside, wide = false }: AuthLayoutProps) {
  const { t } = useNamespace(["auth", "common"]);

  return (
    <div className="auth-shell">
      <div className="auth-column">
        <header className="auth-top">
          <Link to="/" className="auth-brand">
            <LmsMark size={40} />
            <span>Tapiz LMS</span>
          </Link>
          <LanguageSwitcher />
        </header>

        <main className={`auth-box ${wide ? "is-wide" : ""}`}>{children}</main>

        <footer className="auth-legal">
          <span>© {new Date().getFullYear()} {BRAND.owner}</span>
          <div>
            <PoweredBy />
            <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer"><Globe size={14} />{BRAND.websiteLabel}</a>
            <a href={`mailto:${BRAND.supportEmail}`}><Mail size={14} />{BRAND.supportEmail}</a>
          </div>
          <div>
            <Link to="/privacy">{t("common:sidebar.privacy")}</Link>
            <Link to="/terms">{t("common:sidebar.terms")}</Link>
          </div>
        </footer>
      </div>

      <aside className="auth-side">{aside ?? <SemesterAside />}</aside>
    </div>
  );
}
