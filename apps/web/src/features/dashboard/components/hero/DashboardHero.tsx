import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import { latinToCyrillic, nameInitials } from "../../../../utils/latinToCyrillic";

function pad(n: number) {
  return String(n).padStart(2, "0");
}

interface PillItem {
  label: string;
  value: ReactNode;
  cls: string;
}

interface DashboardHeroProps {
  now: Date;
  firstName: string;
  activeSubjCount: number | null;
  weeklyTotalSessions: number;
  uniqueAtRiskCount: number;
  pillData: PillItem[];
  facultyLogoUrl?: string | null;
  facultyName?: string | null;
  facultyShortName?: string | null;
  universityName?: string | null;
  universityShortName?: string | null;
}

export function DashboardHero({
  now,
  firstName,
  activeSubjCount,
  weeklyTotalSessions,
  uniqueAtRiskCount,
  pillData,
  facultyLogoUrl,
  facultyName,
  facultyShortName,
  universityName,
  universityShortName,
}: DashboardHeroProps) {
  const { t, i18n } = useTranslation("dashboard");
  const isCyrl = i18n.language === "sr-Cyrl";
  const label = (text: string | null | undefined) =>
    text ? (isCyrl ? latinToCyrillic(text) : text) : null;
  const shortLabel = (short: string | null | undefined, full: string | null | undefined) => {
    const s = short ?? (full ? nameInitials(full) : null);
    return label(s);
  };

  function greeting(h: number) {
    if (h >= 6 && h < 12) return t("greetings.morning");
    if (h >= 12 && h < 20) return t("greetings.afternoon");
    return t("greetings.evening");
  }

  const dayName = t(`greetings.days.${now.getDay()}`);
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

  return (
    <section className="grid grid-cols-1 gap-7 pb-7 pt-2 lg:grid-cols-2">
      <div>
        <div className="mb-3.5 flex items-center gap-3 font-mono text-[10.5px] tracking-[.18em] text-txt-3 uppercase">
          <span className="h-2 w-2 shrink-0 bg-signal-400 tz-pulse" />
          <span>{dayName} - {dateStr} - {pad(now.getHours())}:{pad(now.getMinutes())}</span>
        </div>
        <h1 className="font-display text-[clamp(32px,5vw,56px)] font-semibold leading-[1.02] tracking-tight text-txt-1">
          {greeting(now.getHours())},{" "}
          <span className="relative isolate inline-block px-0.5 text-primary-300">
            {firstName}
            <span className="absolute -bottom-1 left-0 right-0 -z-10 h-1.5 bg-signal-400" />
          </span>
          <span className="text-signal-400">.</span>
        </h1>
        <div className="mt-3.5 flex flex-wrap gap-5 font-mono text-sm tracking-[.02em] text-txt-2">
          <span>
            <b className="font-semibold text-txt-1">{activeSubjCount ?? "-"}</b>{" "}
            {t("assistant.kpi.activeSubjects").toLowerCase()}
          </span>
          <span className="text-txt-4">-</span>
          <span>
            <b className="font-semibold text-txt-1">{weeklyTotalSessions}</b> {t("assistant.kpi.weeklyAvg")}
          </span>
          {uniqueAtRiskCount > 0 && (
            <>
              <span className="text-txt-4">-</span>
              <span>
                <b className="font-semibold text-warn">{uniqueAtRiskCount}</b>{" "}
                {t("assistant.shortcuts.atRisk").toLowerCase()}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex self-end border border-border bg-ink-200">
        {facultyLogoUrl ? (
          <div className="flex flex-1 items-center gap-2 border-r border-border p-3.5 px-4">
            <img
              src={facultyLogoUrl}
              alt={facultyName ?? "Faculty logo"}
              className="faculty-logo h-8 w-auto max-w-16 shrink-0 object-contain"
            />
            <div className="flex min-w-0 flex-col justify-center">
              {(universityName || universityShortName) && (
                <>
                  <span className="hidden font-mono text-[8px] leading-tight tracking-[.14em] text-txt-4 uppercase sm:block">
                    {label(universityName)}
                  </span>
                  <span className="font-mono text-[8px] leading-tight tracking-[.14em] text-txt-4 uppercase sm:hidden">
                    {shortLabel(universityShortName, universityName)}
                  </span>
                </>
              )}
              {(facultyName || facultyShortName) && (
                <>
                  <span className="hidden font-mono text-[8.5px] font-semibold leading-tight tracking-[.06em] text-txt-3 sm:block">
                    {label(facultyName)}
                  </span>
                  <span className="font-mono text-[8.5px] font-semibold leading-tight tracking-[.06em] text-txt-3 sm:hidden">
                    {shortLabel(facultyShortName, facultyName)}
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          pillData.slice(0, 1).map(({ label: lbl, value, cls }) => (
            <div key={0} className={`flex flex-1 flex-col border-r border-border p-3.5 px-4 text-txt-1 ${cls}`}>
              <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3 uppercase">{lbl}</div>
              <div className="mt-1.5 font-display text-[22px] font-semibold leading-none">{value}</div>
            </div>
          ))
        )}
        {pillData.slice(1).map(({ label: lbl, value, cls }, index) => (
          <div
            key={index + 1}
            className={`flex flex-1 flex-col border-r border-border p-3.5 px-4 text-txt-1 last:border-r-0 ${cls}`}
          >
            <div className="font-mono text-[9.5px] tracking-[.18em] text-txt-3 uppercase">{lbl}</div>
            <div className="mt-1.5 font-display text-[22px] font-semibold leading-none">{value}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
