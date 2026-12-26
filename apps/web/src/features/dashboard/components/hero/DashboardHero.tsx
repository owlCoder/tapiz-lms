import { useTranslation } from "react-i18next";
import { latinToCyrillic } from "../../../../utils/latinToCyrillic";
import { dateLocale } from "../../../../utils/date";
import { DashboardHeroActions } from "./DashboardHeroActions";
import type { DashboardHeroProps } from "./dashboardHero.types";

/**
 * Role dashboard header shared by teaching staff, faculty managers and admins: greeting, today's
 * date with role and institution, and either shortcuts (`actions`) or a row of figures (`metrics`).
 */
export function DashboardHero({
  now,
  firstName,
  roleLabel,
  description,
  metrics = [],
  actions,
  facultyName,
  universityName,
}: DashboardHeroProps) {
  const { t, i18n } = useTranslation("dashboard");
  const localize = (value: string) => (i18n.language === "sr-Cyrl" ? latinToCyrillic(value) : value);
  const hour = now.getHours();
  const greeting = t(hour >= 6 && hour < 12 ? "greetings.morning" : hour < 20 ? "greetings.afternoon" : "greetings.evening");
  const today = now.toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const institution = facultyName ?? universityName;

  return (
    <div className="flex flex-col gap-3.5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-txt-1">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-txt-3">
            <span className="inline-block first-letter:uppercase">{today}</span>
            {" · "}
            <span className="inline-block first-letter:uppercase">{roleLabel}</span>
            {institution ? ` · ${localize(institution)}` : ""}
          </p>
          {description ? <p className="mt-1 max-w-2xl text-sm text-txt-2">{description}</p> : null}
        </div>
        {actions && actions.length > 0 ? <DashboardHeroActions actions={actions} /> : null}
      </header>

      {!actions?.length && metrics.length > 0 ? (
        <dl className="grid grid-cols-2 gap-3.5 lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr">
          {metrics.map((metric) => (
            <div key={metric.label} className="tapiz-card p-4">
              <dt className="flex items-center justify-between gap-3 text-xs font-semibold text-txt-3">
                {metric.label}
                <span aria-hidden="true">{metric.icon}</span>
              </dt>
              <dd className={`m-0 mt-2 text-2xl font-bold leading-none tracking-tight ${metric.tone ?? "text-txt-1"}`}>
                {metric.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
    </div>
  );
}
