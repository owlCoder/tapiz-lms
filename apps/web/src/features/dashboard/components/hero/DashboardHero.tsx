import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, CalendarMonth } from "@tapizlabs/ui";
import { latinToCyrillic } from "../../../../utils/latinToCyrillic";

function pad(value: number) {
  return String(value).padStart(2, "0");
}

interface DashboardHeroMetric {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: string;
}

interface DashboardHeroProps {
  now: Date;
  firstName: string;
  roleLabel: string;
  description?: string;
  metrics: DashboardHeroMetric[];
  facultyLogoUrl?: string | null;
  facultyName?: string | null;
  universityName?: string | null;
}

export function DashboardHero({
  now,
  firstName,
  roleLabel,
  description,
  metrics,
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
    <section className="relative isolate overflow-hidden rounded-2xl border border-border/70 bg-ink-200 shadow-sm">
      <div aria-hidden="true" className="absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-primary-300/12 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-28 left-1/3 -z-10 h-56 w-56 rounded-full bg-signal-400/10 blur-3xl" />

      <div className="grid gap-8 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)] lg:items-end lg:p-8">
        <div className="min-w-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-ink-100/75 px-3 py-1.5 text-[11px] font-semibold text-txt-3 shadow-sm backdrop-blur-sm">
            <CalendarMonth size={13} className="text-primary-300" />
            <span>{dayName} · {date} · {pad(hour)}:{pad(now.getMinutes())}</span>
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal-400 tz-pulse" />
          </div>

          <h1 className="max-w-2xl font-display text-[clamp(34px,5vw,52px)] font-semibold leading-[1.02] tracking-tight text-txt-1">
            {greeting},{" "}
            <span className="relative isolate inline-block text-primary-300">
              {firstName}
              <span className="absolute -bottom-0.5 left-0 right-0 -z-10 h-2 rounded-full bg-signal-400/45" />
            </span>
            <span className="text-signal-400">.</span>
          </h1>

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-border/60 pt-5">
            <span className="rounded-full border border-primary-300/20 bg-primary-300/8 px-3 py-1 text-[11px] font-semibold capitalize text-primary-300">
              {roleLabel}
            </span>
            {description ? <p className="text-xs text-txt-4">{description}</p> : null}
          </div>

          {(facultyName || universityName) ? (
            <div className="mt-4 flex max-w-xl items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border/70 bg-ink-100/80">
                {facultyLogoUrl ? (
                  <img src={facultyLogoUrl} alt={facultyName ?? "Faculty logo"} className="faculty-logo h-7 w-auto max-w-8 object-contain" />
                ) : (
                  <BookOpen size={17} className="text-primary-300" />
                )}
              </span>
              <span className="min-w-0">
                {universityName ? <span className="block truncate text-[11px] text-txt-4">{localize(universityName)}</span> : null}
                {facultyName ? <span className="block truncate text-xs font-semibold text-txt-2">{localize(facultyName)}</span> : null}
              </span>
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {metrics.map((metric, index) => (
            <div
              key={metric.label}
              className={`rounded-xl border border-border/70 bg-ink-100/80 p-4 shadow-sm backdrop-blur-sm ${
                metrics.length === 3 && index === 2 ? "col-span-2" : ""
              }`}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <span className="text-[11px] font-semibold text-txt-3">{metric.label}</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300">
                  {metric.icon}
                </span>
              </div>
              <div className={`font-display text-3xl font-semibold leading-none ${metric.tone ?? "text-txt-1"}`}>
                {metric.value}
              </div>
              <div className="mt-2 h-1 w-10 rounded-full bg-primary-300" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
