import { Link } from "react-router-dom";
import type { FooterLinkItem } from "./types";

export function FooterNavLink({ link }: { link: FooterLinkItem }) {
  const className = "flex items-center gap-2 text-sm transition-colors duration-150 text-txt-3 hover:text-primary-300";

  if (link.to) {
    return (
      <Link to={link.to} className={className}>
        {link.icon}
        {link.label}
      </Link>
    );
  }

  return (
    <a href={link.href} className={className}>
      {link.icon}
      {link.label}
    </a>
  );
}
