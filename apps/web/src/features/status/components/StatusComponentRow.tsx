import type { ReactNode } from "react";
import type { TFunction } from "i18next";
import type { StatusHistoryPoint, SystemHealthComponent } from "../models/SystemStatus";
import { StatusHistory } from "./StatusHistory";

export function StatusComponentRow({
  icon,
  name,
  description,
  impact,
  component,
  statusLabel,
  points,
  locale,
  t,
}: {
  icon: ReactNode;
  name: string;
  description: string;
  impact: string;
  component: SystemHealthComponent;
  statusLabel: string;
  points: StatusHistoryPoint[];
  locale: string;
  t: TFunction;
}) {
  // What the outage means for teaching only matters while something is wrong.
  const showImpact = component.status === "degraded" || component.status === "unavailable";
  const known = points.filter((point) => point.status !== "unknown");
  const succeeded = known.filter((point) => point.status === "operational").length;
  const facts = [
    component.latencyMs === undefined || component.status !== "operational" ? null : `${component.latencyMs} ms`,
    known.length > 1 ? t("status.uptime", { percent: Math.floor((succeeded / known.length) * 100) }) : null,
  ].filter(Boolean).join(" · ");

  return (
    <li className={`st-card is-${component.status}`}>
      <div className="st-card-head">
        <span className="st-card-icon" aria-hidden="true">{icon}</span>
        <h3>{name}</h3>
        <span className={`st-pill is-${component.status}`}>
          <span aria-hidden="true" />
          {statusLabel}
        </span>
      </div>
      <p className="st-card-text">{description}</p>
      {showImpact && <p className="st-card-impact">{impact}</p>}
      <div className="st-card-foot">
        {facts && <p className="st-card-facts">{facts}</p>}
        <StatusHistory points={points} locale={locale} t={t} />
      </div>
    </li>
  );
}
