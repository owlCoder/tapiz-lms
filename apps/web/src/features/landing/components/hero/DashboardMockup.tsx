import { LogoMark } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

export function DashboardMockup() {
  const { t } = useNamespace("landing");
  const bars = [52, 66, 58, 74, 80, 72, 88];
  const days = t("hero.mockup.days", { returnObjects: true }) as string[];
  const navItems = t("hero.mockup.nav", { returnObjects: true }) as string[];
  const stats = t("hero.mockup.stats", { returnObjects: true }) as Array<{ label: string; value: string }>;
  const activities = t("hero.mockup.activities", { returnObjects: true }) as string[];

  return (
    <div className="landing-dashboard relative overflow-hidden">
      <div className="landing-dashboard-header flex items-center gap-3 px-4 py-3">
        <LogoMark size={24} className="bg-[color:var(--landing-accent)]" />
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[color:var(--landing-text)]">Tapiz Command</div>
          <div className="truncate font-mono text-[10px] font-semibold text-[color:var(--landing-subtle)]">tapiz.app / campus-ops</div>
        </div>
        <span className="border border-[color:var(--color-good)] bg-[color-mix(in_srgb,var(--color-good)_12%,var(--landing-surface-raised))] px-3 py-1 text-[10px] font-black uppercase tracking-[0.12em] text-[color:var(--color-good)]">
          {t("hero.mockup.live")}
        </span>
      </div>

      <div className="grid min-h-[32rem] grid-cols-1 lg:grid-cols-[172px_1fr]">
        <aside className="landing-dashboard-sidebar hidden p-4 lg:block">
          <div className="landing-dashboard-card-strong mb-6 p-3">
            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-[color:var(--landing-subtle)]">SLA</div>
            <div className="mt-2 font-display text-3xl font-black tracking-[-0.05em] text-[color:var(--landing-text)]">99.9%</div>
            <div className="mt-1 text-[10px] leading-4 text-[color:var(--landing-muted)]">{t("hero.mockup.systemHealth")}</div>
          </div>
          <div className="grid gap-2">
            {navItems.map((item, index) => (
              <span
                key={item}
                className={index === 0
                  ? "border border-[color:var(--landing-text)] bg-[color:var(--landing-accent)] px-3 py-2 text-[11px] font-black text-[color:var(--btn-primary-color)]"
                  : "border border-transparent px-3 py-2 text-[11px] font-bold text-[color:var(--landing-muted)] hover:border-[color:var(--landing-border)]"}
              >
                {item}
              </span>
            ))}
          </div>
        </aside>

        <main className="grid gap-4 p-3 sm:p-5">
          <div className="landing-dashboard-card-strong flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[9px] font-black uppercase tracking-[0.22em] text-[color:var(--landing-accent)]">{t("hero.mockup.commandCenter")}</div>
              <div className="mt-1 font-display text-xl font-black tracking-[-0.04em] text-[color:var(--landing-text)]">{t("hero.mockup.workspace")}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className="border border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] px-3 py-1 text-[10px] font-black text-[color:var(--landing-muted)]">SAML/SSO</span>
              <span className="flex h-8 w-8 items-center justify-center border border-[color:var(--landing-text)] bg-[color:var(--landing-signal)] text-[10px] font-black text-[color:var(--color-ink-000)]">JD</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((stat, index) => (
              <div key={stat.label} className="landing-dashboard-card p-4">
                <div className="mb-2 text-[8px] font-black uppercase tracking-[0.18em] text-[color:var(--landing-subtle)]">{stat.label}</div>
                <div className={index === 0 ? "text-2xl font-black text-[color:var(--color-good)]" : index === 1 ? "text-2xl font-black text-[color:var(--landing-accent)]" : "text-2xl font-black text-[color:var(--landing-signal)]"}>
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_0.78fr]">
            <div className="landing-dashboard-card p-4">
              <div className="mb-8 flex items-center justify-between">
                <div className="text-[9px] font-black uppercase tracking-[0.18em] text-[color:var(--landing-subtle)]">{t("hero.mockup.attendanceTrend")}</div>
                <span className="border border-[color:var(--color-good)] px-2 py-1 text-[10px] font-black text-[color:var(--color-good)]">+12%</span>
              </div>
              <div className="flex h-32 items-end gap-2">
                {bars.map((height, index) => (
                  <div key={`${days[index]}-${height}`} className="flex flex-1 flex-col items-center gap-2">
                    <div className="landing-progress-bar w-full" style={{ height: `${height}%`, animationDelay: `${index * 70}ms` }} />
                    <span className="text-[9px] font-bold uppercase text-[color:var(--landing-subtle)]">{days[index]}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="landing-dashboard-card landing-scan-card p-4">
              <div className="mb-4 flex items-center justify-between">
                <div className="text-[9px] font-black uppercase tracking-[0.18em] text-[color:var(--landing-accent)]">{t("hero.mockup.qrSession")}</div>
                <span className="border border-[color:var(--landing-border)] px-2 py-1 text-[10px] font-black text-[color:var(--landing-text)]">00:28</span>
              </div>
              <div className="mx-auto grid h-28 w-28 grid-cols-6 gap-1 border border-[color:var(--landing-text)] bg-[color:var(--landing-surface-raised)] p-3">
                {Array.from({ length: 36 }).map((_, index) => (
                  <span key={index} className={(index * 7) % 5 === 0 || index % 7 === 0 ? "bg-[color:var(--landing-text)]" : "bg-[color:var(--landing-accent)] opacity-75"} />
                ))}
              </div>
              <div className="mt-4 text-center text-[11px] font-black text-[color:var(--landing-muted)]">{t("hero.mockup.scanReady")}</div>
            </div>
          </div>

          <div className="landing-dashboard-card p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[9px] font-black uppercase tracking-[0.18em] text-[color:var(--landing-subtle)]">{t("hero.mockup.activity")}</span>
              <span className="h-2 w-2 bg-[color:var(--color-good)]" />
            </div>
            <div className="grid gap-2">
              {activities.map((item) => (
                <div key={item} className="flex items-center gap-2 text-[11px] font-semibold text-[color:var(--landing-muted)]">
                  <span className="h-1.5 w-1.5 bg-[color:var(--landing-accent)]" />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
