import { usePlan } from "./usePlan";
import { PLANS } from "./planData";
import { PLAN_LABELS } from "./planConfig";

function CheckIcon({ color }: { color: string }) {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function PlanStatusCard() {
  const { plan, isPro, isStarter } = usePlan();
  const planDef = PLANS.find((p) => p.type === plan) ?? PLANS[0];

  return (
    <div
      className="border border-border bg-ink-200 flex flex-col"
      style={{
        borderLeft: `3px solid ${planDef.accent === "var(--color-primary-300)" ? "var(--color-primary-300)" : planDef.accent}`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div
            className="font-mono text-[9px] tracking-[.2em] uppercase px-2 py-0.5 font-bold"
            style={{
              color: planDef.accent === "var(--color-primary-300)" ? "var(--color-primary-300)" : planDef.accent,
              background: `color-mix(in srgb, ${planDef.accent === "var(--color-primary-300)" ? "var(--color-primary-300)" : planDef.accent} 12%, transparent)`,
              border: `1px solid color-mix(in srgb, ${planDef.accent === "var(--color-primary-300)" ? "var(--color-primary-300)" : planDef.accent} 30%, transparent)`,
            }}
          >
            {PLAN_LABELS[plan]}
          </div>
          <div className="font-display text-sm font-semibold text-txt-1">Status licence</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 bg-good tz-pulse shrink-0" />
          <span className="font-mono text-[10px] text-good tracking-[.06em]">AKTIVNA</span>
        </div>
      </div>

      {/* Body */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-0">
        {/* Left — plan info */}
        <div className="px-5 py-4 border-b sm:border-b-0 sm:border-r border-border flex flex-col gap-3">
          <div>
            <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-4 mb-1">Plan</div>
            <div className="font-display text-[22px] font-bold leading-none text-txt-1">{planDef.price}</div>
            {planDef.period && (
              <div className="font-mono text-[10px] text-txt-4 mt-1">{planDef.period}</div>
            )}
          </div>
          <p className="font-mono text-[11px] text-txt-3 leading-relaxed">{planDef.desc}</p>
          {isStarter && (
            <a
              href="mailto:admin@tapiz.rs"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border text-txt-3 hover:text-txt-1 hover:border-primary-300 transition-colors font-mono text-[10px] tracking-[.08em] uppercase no-underline self-start"
            >
              Nadogradite plan
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
              </svg>
            </a>
          )}
          {isPro && (
            <div className="font-mono text-[9.5px] tracking-[.12em] text-txt-4 flex items-center gap-1.5">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-signal-400">
                <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
              </svg>
              Istek: po završetku beta faze
            </div>
          )}
        </div>

        {/* Right — features */}
        <div className="px-5 py-4 flex flex-col gap-2">
          <div className="font-mono text-[9.5px] tracking-[.18em] uppercase text-txt-4 mb-1">Uključene funkcije</div>
          <ul className="flex flex-col gap-2">
            {planDef.features.map((f) => (
              <li key={f} className="flex items-center gap-2 text-[12px] text-txt-2">
                <span className="shrink-0">
                  <CheckIcon color={planDef.accent === "var(--color-primary-300)" ? "var(--color-primary-300)" : planDef.accent} />
                </span>
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
