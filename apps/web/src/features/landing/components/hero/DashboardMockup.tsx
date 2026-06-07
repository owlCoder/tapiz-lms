import { LogoMark } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function DashboardMockup() {
  const { t } = useNamespace("landing");
  const bars = [42, 58, 49, 71, 76, 69, 86];
  const days = t("hero.mockup.days", { returnObjects: true }) as string[];
  const navItems = t("hero.mockup.nav", { returnObjects: true }) as string[];
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Array<{ label: string; value: string }>;
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <div className="relative w-full overflow-hidden rounded-[2rem] border border-border bg-ink-200 shadow-2xl ring-1 ring-white/5">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_20%_0%,color-mix(in_srgb,var(--color-primary-300)_18%,transparent),transparent_36%),radial-gradient(circle_at_80%_20%,rgba(255,255,255,0.08),transparent_28%)]" />

      <div className="relative flex items-center gap-1.5 border-b border-border bg-ink-100/90 px-4 py-3 backdrop-blur">
        {["#FF5F57", "#FFBD2E", "#28C840"].map((color) => (
          <span key={color} className="h-2.5 w-2.5 rounded-full opacity-80" style={{ background: color }} />
        ))}
        <span className="flex-1 text-center font-mono text-[10px] tracking-[0.24em] text-txt-4">tapiz.app</span>
      </div>

      <div className="relative flex items-center justify-between border-b border-border bg-ink-100/70 px-4 py-3">
        <div className="flex items-center gap-2">
          <LogoMark size={22} className="bg-primary-900" />
          <span className="font-display text-sm font-bold text-txt-1">Tapiz</span>
        </div>
        <div className="hidden items-center gap-4 sm:flex">
          {navItems.map((item, index) => (
            <span key={item} className={`text-[10px] ${index === 0 ? "font-semibold text-primary-300" : "text-txt-4"}`}>
              {item}
            </span>
          ))}
        </div>
        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-primary-300/30 bg-primary-300/15 text-[10px] font-bold text-primary-300">
          JD
        </div>
      </div>

      <div className="relative grid gap-3 p-3 sm:p-4">
        <div className="grid grid-cols-3 gap-2">
          {stats.map((stat, index) => (
            <div key={stat.label} className="rounded-2xl border border-border bg-ink-100/80 p-3 shadow-sm">
              <div className="mb-1 font-mono text-[8px] uppercase tracking-[0.18em] text-txt-4">{stat.label}</div>
              <div className={index === 0 ? "text-xl font-black text-good" : index === 1 ? "text-xl font-black text-primary-300" : "text-xl font-black text-signal-400"}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_0.78fr]">
          <div className="rounded-2xl border border-border bg-ink-100/80 p-3">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-txt-4">{t("hero.mockup.attendanceTrend")}</span>
              <span className="rounded-full bg-good/10 px-2 py-0.5 text-[9px] font-bold text-good">+12%</span>
            </div>
            <div className="flex h-20 items-end gap-2">
              {bars.map((height, index) => (
                <div key={`${days[index]}-${height}`} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t-lg bg-primary-300/35 transition-all duration-300"
                    style={{ height: `${height}%`, opacity: index === bars.length - 1 ? 1 : 0.42 }}
                  />
                  <span className="text-[8px] text-txt-4">{days[index]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="scanline-card relative overflow-hidden rounded-2xl border border-primary-300/30 bg-primary-300/8 p-3">
            <div className="mb-3 font-mono text-[9px] uppercase tracking-[0.2em] text-txt-4">{t("hero.mockup.qrSession")}</div>
            <div className="mx-auto grid h-24 w-24 grid-cols-5 gap-1 rounded-2xl border border-primary-300/20 bg-ink-000 p-2">
              {Array.from({ length: 25 }).map((_, index) => (
                <span
                  key={index}
                  className={(index % 3 === 0 || [0, 1, 5, 6, 18, 19, 23, 24].includes(index)) ? "rounded-sm bg-primary-300" : "rounded-sm bg-primary-300/15"}
                />
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between text-[10px] text-txt-4">
              <span>{t("hero.mockup.scanReady")}</span>
              <span className="text-primary-300">00:28</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-ink-100/80 p-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-txt-4">{t("hero.mockup.activity")}</span>
            <span className="h-2 w-2 rounded-full bg-good" />
          </div>
          <div className="grid gap-2">
            {activities.map((item) => (
              <div key={item} className="flex items-center gap-2 text-[11px] text-txt-3">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-300" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
