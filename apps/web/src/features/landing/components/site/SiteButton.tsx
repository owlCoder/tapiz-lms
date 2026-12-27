import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface SiteButtonProps {
  to: string;
  icon: ReactNode;
  children: ReactNode;
  variant?: "default" | "accent" | "ink";
  className?: string;
}

/** A link that acts, always with an icon next to its text. */
export function SiteButton({ to, icon, children, variant = "default", className = "" }: SiteButtonProps) {
  const classes = `site-button is-${variant} ${className}`.trim();
  const content = (
    <>
      <span className="site-button__icon" aria-hidden="true">{icon}</span>
      <span>{children}</span>
    </>
  );

  return /^(https?:|mailto:)/.test(to)
    ? <a href={to} className={classes}>{content}</a>
    : <Link to={to} className={classes}>{content}</Link>;
}
