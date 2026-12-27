import type { ReactNode } from "react";

interface AuthHeadingProps {
  icon: ReactNode;
  title: string;
  subtitle?: ReactNode;
}

/** The top of an auth card: an accent icon tile beside the page title. */
export function AuthHeading({ icon, title, subtitle }: AuthHeadingProps) {
  return (
    <div className="auth-heading">
      <span className="auth-tile" aria-hidden="true">{icon}</span>
      <div className="min-w-0">
        <h1 className="auth-title">{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}
      </div>
    </div>
  );
}
