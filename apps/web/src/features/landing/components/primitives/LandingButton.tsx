import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import { isExternalLink } from "./landingUtils";

export function LandingButton({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
}) {
  const content = (
    <>
      <span>{children}</span>
      <ArrowRight size={14} />
    </>
  );
  const classes = `lp-btn lp-btn-${variant} ${className}`.trim();

  if (href.startsWith("#") || isExternalLink(href)) {
    return <a href={href} className={classes}>{content}</a>;
  }

  return <Link to={href} className={classes}>{content}</Link>;
}
