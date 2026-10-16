import type { ReactNode } from "react";
import { ExternalLink } from "@tapizlabs/ui";

export function StatusInfoCard({
  icon,
  title,
  description,
  link,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  link?: { href: string; label: string };
}) {
  return (
    <article className="st-info">
      <span className="st-info-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      <p>{description}</p>
      {link && (
        <a className="st-info-link" href={link.href} target="_blank" rel="noopener noreferrer">
          {link.label}
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}
    </article>
  );
}
