import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { isExternalLink } from "../primitives/landingUtils";

/** Footer anchor that picks <a> for hashes/external URLs and router <Link> for app routes. */
export function FooterLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  // mailto: counts as external for routing but must not open a new tab.
  const newTab = href.startsWith("http");
  if (href.startsWith("#") || href.startsWith("/#") || isExternalLink(href)) {
    return (
      <a href={href} className={className} {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  }
  return <Link to={href} className={className}>{children}</Link>;
}
