import type { ReactNode } from "react";
import type { SystemHealthComponent } from "../models/SystemStatus";

export function StatusComponentRow({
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
  // What the outage means for teaching only matters while something is wrong.
  const showImpact = component.status === "degraded" || component.status === "unavailable";
  return (
    <li className={`st-row is-${component.status}`}>
      <span className="st-row-icon" aria-hidden="true">{icon}</span>
      <div className="st-row-copy">
        <h3>{name}</h3>
        <p>{description}</p>
        {showImpact && <p className="st-row-impact">{impact}</p>}
      </div>
      <span className={`st-pill is-${component.status}`}>
        <span aria-hidden="true" />
        {statusLabel}
      </span>
    </li>
  );
}
