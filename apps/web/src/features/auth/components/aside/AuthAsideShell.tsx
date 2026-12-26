import type { ReactNode } from "react";
import { Brand } from "../../../landing/primitives";
import { PoweredBy } from "../../../../shared/components/ui/PoweredBy";
import "./authAside.css";

interface AuthAsideShellProps {
  copyright: string;
  children: ReactNode;
}

/**
 * Side panel shared by login, register, forgot and reset password, in the landing "editorial
 * frame" language: an inset gray-gradient panel, a large thin serif headline and white cards.
 * Colors come from the --lp-* tokens (light/dark) and the accent from the app skin, like the form
 * beside it.
 */
export function AuthAsideShell({ copyright, children }: AuthAsideShellProps) {
  return (
    <aside className="auth-aside auth-aside-v2 hidden lg:flex lg:w-[46%] lg:flex-col">
      <header className="auth-aside-v2-header">
        <Brand />
        <span className="auth-aside-v2-product">LMS</span>
      </header>

      <div className="auth-aside-v2-body">
        <div className="auth-aside-v2-content">{children}</div>
      </div>

      <footer className="auth-aside-v2-footer">
        <span>{copyright}</span>
        <PoweredBy />
      </footer>
    </aside>
  );
}
