import type { ReactNode } from "react";
import type { SystemHealthComponent } from "../models/SystemStatus";

export function StatusComponentCard({
  icon,
  name,
  description,
  impact,
  component,
  statusLabel,
}: {
  icon: ReactNode;
  name: string;
  description: string;
  impact: string;
  component: SystemHealthComponent;
  statusLabel: string;
}) {
  return (
    <article className="lp-status-service-card">
      <div className="lp-status-service-icon" aria-hidden="true">{icon}</div>
      <div className="lp-status-service-copy">
        <div className="lp-status-service-title-row">
          <h3>{name}</h3>
          <span className={`lp-status-pill is-${component.status}`}>
            <span aria-hidden="true" />
            {statusLabel}
          </span>
        </div>
        <p>{description}</p>
        <p className="lp-status-service-impact">{impact}</p>
      </div>
    </article>
  );
}

