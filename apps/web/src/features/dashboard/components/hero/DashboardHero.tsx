import { useTranslation } from "react-i18next";
import { BookOpen } from "@tapizlabs/ui";
import { latinToCyrillic } from "../../../../utils/latinToCyrillic";
import { DashboardHeroActions } from "./DashboardHeroActions";
import type { DashboardHeroProps } from "./dashboardHero.types";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Role dashboard hero shared by teaching staff, faculty managers and admins. Soft layered
 * surface, a dash caption with the live date, a large greeting, role and institution, and on the
 * right either shortcuts (`actions`) or glanceable figures (`metrics`). Colors are semantic
 * tokens only, so it follows light/dark and every skin.
 */
export function DashboardHero({
  now,
  firstName,
  roleLabel,
  description,
  metrics = [],
  actions,
  facultyLogoUrl,
  facultyName,
  universityName,
}: DashboardHeroProps) {
  const { t, i18n } = useTranslation("dashboard");
  const isCyrillic = i18n.language === "sr-Cyrl";
  const localize = (value: string | null | undefined) =>
    value ? (isCyrillic ? latinToCyrillic(value) : value) : null;
  const hour = now.getHours();
  const greeting = hour >= 6 && hour < 12
    ? t("greetings.morning")
    : hour < 20
      ? t("greetings.afternoon")
      : t("greetings.evening");
  const dayName = t(`greetings.days.${now.getDay()}`);
  const date = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

  return (
    <section className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-linear-to-b from-ink-300 to-ink-200 shadow-sm">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 size-80 rounded-full bg-primary-300/10 blur-3xl" />

      <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)] lg:items-center lg:p-9">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest text-txt-3">
            <span aria-hidden="true" className="h-px w-4 bg-current" />
            <span>{dayName} · {date} · {pad(hour)}:{pad(now.getMinutes())}</span>
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-good tz-pulse" />
          </div>

          <h1 className="mt-5 max-w-2xl font-display text-[clamp(2.25rem,5vw,3.5rem)] font-semibold leading-[1.02] tracking-tight text-txt-1">
            <span className="font-medium text-txt-3">{greeting},</span> {firstName}.
          </h1>
          {description ? <p className="mt-3 max-w-xl text-sm text-txt-2">{description}</p> : null}

          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border/60 pt-5">
            <span className="rounded-full border border-border bg-ink-200 px-3 py-1 text-xs font-semibold capitalize text-txt-2">
              {roleLabel}
            </span>
            {(facultyName || universityName) ? (
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/60 bg-ink-200">
                  {facultyLogoUrl ? (
                    <img src={facultyLogoUrl} alt={facultyName ?? "Faculty logo"} className="faculty-logo h-7 w-auto max-w-8 object-contain" />
                  ) : (
                    <BookOpen size={17} className="text-primary-300" />
                  )}
                </span>
                <span className="min-w-0">
                  {universityName ? <span className="block truncate text-xs text-txt-3">{localize(universityName)}</span> : null}
                  {facultyName ? <span className="block truncate text-sm font-semibold text-txt-1">{localize(facultyName)}</span> : null}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        {actions && actions.length > 0 ? (
          <DashboardHeroActions actions={actions} />
        ) : metrics.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5">
            {metrics.map((metric, index) => (
              <div
                key={metric.label}
                className={`rounded-xl border border-border/50 bg-ink-200/80 p-4 backdrop-blur-sm ${
                  metrics.length === 3 && index === 2 ? "col-span-2" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-txt-3">{metric.label}</span>
                  <span className="text-txt-4">{metric.icon}</span>
                </div>
                <div className={`mt-4 font-display text-3xl font-semibold leading-none tracking-tight ${metric.tone ?? "text-txt-1"}`}>
                  {metric.value}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
