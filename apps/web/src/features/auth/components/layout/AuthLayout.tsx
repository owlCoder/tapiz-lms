import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { LmsMark } from "../../../../shared/components/ui/LmsMark";
import { PublicFooter } from "../../../../shared/components/ui/PublicFooter";
import { AuthAside } from "./AuthAside";
import "./auth-layout.css";

interface AuthLayoutProps {
  children: ReactNode;
  /** Replaces the example semester, e.g. with the steps of the registration. */
  aside?: ReactNode;
  /** A wider form column, for forms with fields side by side. */
  wide?: boolean;
}

/** Frame of sign-in, registration and password pages: the form, and an accent panel beside it. */
export function AuthLayout({ children, aside, wide = false }: AuthLayoutProps) {
  useNamespace(["auth", "common"]);

  return (
    <div className="auth-shell">
      <div className="auth-column">
        <header className="auth-top">
          <Link to="/about" className="auth-brand">
            <LmsMark size={40} />
            <span>Tapiz LMS</span>
          </Link>
          <LanguageSwitcher />
        </header>

        <main className={`auth-box ${wide ? "is-wide" : ""}`}>
          <div className="auth-card">{children}</div>
        </main>

        <PublicFooter />
      </div>

      <aside className="auth-side">{aside ?? <AuthAside />}</aside>
    </div>
  );
}
