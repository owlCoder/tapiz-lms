import { useTranslation } from "react-i18next";

function pad(n: number) { return String(n).padStart(2, "0"); }

interface PillItem {
  label: string;
  value: React.ReactNode;
  cls: string;
}

interface DashboardHeroProps {
  now: Date;
  firstName: string;
  activeSubjCount: number | null;
  weeklyTotalSessions: number;
  uniqueAtRiskCount: number;
  pillData: PillItem[];
}

export function DashboardHero({
  now,
  firstName,
  activeSubjCount,
  weeklyTotalSessions,
  uniqueAtRiskCount,
  pillData,
}: DashboardHeroProps) {
  const { t } = useTranslation("dashboard");

  function greeting(h: number) {
    if (h >= 6 && h < 12) return t("greetings.morning");
    if (h >= 12 && h < 20) return t("greetings.afternoon");
    return t("greetings.evening");
  }

  const dayName = t(`greetings.days.${now.getDay()}`);
  const dateStr = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;

  return (
    <section className="grid gap-7 pb-7 pt-2 grid-cols-1 lg:grid-cols-2">
      <div>
        <div className="font-mono text-[10.5px] tracking-[.18em] uppercase text-txt-3 flex items-center gap-3 mb-3.5">
          <span className="w-2 h-2 bg-signal-400 tz-pulse shrink-0" />
          <span>{dayName} · {dateStr} · {pad(now.getHours())}:{pad(now.getMinutes())}</span>
        </div>
        <h1 className="font-display font-semibold leading-[1.02] tracking-tight"
          style={{ fontSize: "clamp(32px, 5vw, 56px)" }}>
          {greeting(now.getHours())},{" "}
          <span className="text-primary-300 relative inline-block px-0.5 isolate">
            {firstName}
            <span className="absolute left-0 right-0 -bottom-1 h-1.5 bg-signal-400 -z-10" />
          </span>
          <span className="text-signal-400">.</span>
        </h1>
        <div className="flex gap-5 flex-wrap font-mono text-sm text-txt-2 tracking-[.02em] mt-3.5">
          <span><b className="text-txt-1 font-semibold">{activeSubjCount ?? "—"}</b> {t("assistant.kpi.activeSubjects").toLowerCase()}</span>
          <span className="text-txt-4">·</span>
          <span><b className="text-txt-1 font-semibold">{weeklyTotalSessions}</b> {t("assistant.kpi.weeklyAvg")}</span>
          {uniqueAtRiskCount > 0 && (
            <>
              <span className="text-txt-4">·</span>
              <span><b className="text-warn font-semibold">{uniqueAtRiskCount}</b> {t("assistant.shortcuts.atRisk").toLowerCase()}</span>
            </>
          )}
        </div>
      </div>

      <div className="border border-border bg-ink-200 self-end flex">
        {pillData.map(({ label, value, cls }, i) => (
          <div key={i} className={`p-3.5 px-4 border-r border-border last:border-r-0 flex-1 flex flex-col ${cls}`}>
            <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-3">{label}</div>
            <div className="font-display font-semibold text-[22px] mt-1.5 leading-none">{value}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
