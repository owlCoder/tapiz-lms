import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Button, CheckCircle, CreditCard } from "@tapizlabs/ui";
import type { FeatureKey } from "../models/planConfig";
import { usePlanData } from "../models/planData";
import { UpgradePlanDialog } from "./UpgradePlanDialog";

export function UpgradePrompt({ feature: _feature }: { feature: FeatureKey }) {
  void _feature;
  const { t } = useTranslation("dashboard");
  const [open, setOpen] = useState(false);
  const plans = usePlanData();
  const featuredPlan = plans.find((plan) => plan.highlighted) ?? plans[0];

  return (
    <>
      <section className="relative isolate w-full overflow-hidden rounded-3xl border border-border/65 bg-ink-200 shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 4% 4%, color-mix(in srgb, var(--color-primary-300) 11%, transparent), transparent 32%), radial-gradient(circle at 96% 100%, color-mix(in srgb, var(--color-signal-400) 7%, transparent), transparent 28%)",
          }}
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden text-primary-300"
        >
          <svg
            viewBox="0 0 120 88"
            fill="none"
            className="absolute -left-5 bottom-13 w-32 -rotate-8 opacity-[0.055] sm:w-40"
          >
            <rect x="9" y="14" width="82" height="54" rx="12" stroke="currentColor" strokeWidth="1.5" />
            <path d="M25 31h28M25 42h49M25 53h36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="94" cy="22" r="15" stroke="currentColor" strokeWidth="1.5" />
            <path d="m87 22 5 5 9-11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>

          <svg
            viewBox="0 0 150 112"
            fill="none"
            className="absolute -right-5 -top-5 w-40 rotate-8 opacity-[0.06] sm:w-52"
          >
            <rect x="28" y="18" width="92" height="66" rx="14" stroke="currentColor" strokeWidth="1.5" />
            <rect x="14" y="31" width="92" height="66" rx="14" stroke="currentColor" strokeWidth="1.5" />
            <path d="M34 51h42M34 63h54M34 75h31" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>

          <div className="absolute left-[54%] top-7 hidden grid-cols-4 gap-2 opacity-[0.07] lg:grid">
            {Array.from({ length: 12 }, (_, index) => (
              <span
                key={index}
                className={`size-1 rounded-full bg-current ${index % 3 === 0 ? "opacity-45" : "opacity-100"}`}
              />
            ))}
          </div>

          <svg
            viewBox="0 0 72 72"
            fill="none"
            className="absolute bottom-18 right-[39%] hidden w-18 -rotate-12 opacity-[0.05] lg:block"
          >
            <circle cx="36" cy="36" r="26" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 5" />
            <circle cx="36" cy="36" r="15" stroke="currentColor" strokeWidth="1.5" />
            <path d="m29 36 5 5 10-12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <div className="grid gap-7 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.72fr)] lg:items-center lg:p-10">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-primary-300/20 bg-primary-300/9 text-primary-300">
                <CreditCard size={22} />
              </span>
              <div>
                <p className="text-3xs font-bold uppercase tracking-[0.13em] text-primary-300">
                  Tapiz LMS · {featuredPlan.name}
                </p>
                <p className="mt-0.5 text-xs font-medium text-txt-3">{t("plan.dialog.subtitle")}</p>
              </div>
            </div>

            <h2 className="mt-6 max-w-2xl font-display text-3xl font-bold tracking-tight text-txt-1 sm:text-4xl">
              {t("plan.upgradePrompt.title")}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-txt-3">
              {t("plan.upgradePrompt.subtitle")}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                iconRight={<ArrowRight size={16} />}
                onClick={() => setOpen(true)}
              >
                {t("plan.upgradePrompt.cta")}
              </Button>
              <div className="leading-tight">
                <p className="font-display text-lg font-bold text-txt-1">{featuredPlan.price}</p>
                {featuredPlan.period ? <p className="mt-0.5 text-3xs text-txt-4">{featuredPlan.period}</p> : null}
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-primary-300/25 bg-ink-100/70 p-5 shadow-sm">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-primary-300" />
            <div className="flex items-center justify-between gap-3 pl-1">
              <div>
                <p className="text-xs font-semibold text-txt-1">{featuredPlan.name}</p>
                <p className="mt-1 text-2xs text-txt-4">{featuredPlan.desc}</p>
              </div>
              {featuredPlan.badge ? (
                <span className="shrink-0 rounded-full border border-good/25 bg-good/8 px-2.5 py-1 text-3xs font-semibold text-good">
                  {featuredPlan.badge}
                </span>
              ) : null}
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {featuredPlan.features.slice(0, 4).map((feature) => (
                <div
                  key={feature}
                  className="flex min-w-0 items-start gap-2 rounded-xl border border-border/50 bg-ink-200/65 px-3 py-2.5 text-xs leading-5 text-txt-2"
                >
                  <CheckCircle size={14} className="mt-0.5 shrink-0 text-primary-300" aria-hidden="true" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-5 inline-flex items-center gap-1.5 pl-1 text-xs font-semibold text-primary-300 transition-opacity hover:opacity-75"
            >
              {t("plan.upgradePrompt.cta")}
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="grid border-t border-border/50 bg-ink-100/35 sm:grid-cols-3">
          {plans.map((plan, index) => (
            <button
              key={plan.type}
              type="button"
              onClick={() => setOpen(true)}
              className={`group flex min-w-0 items-center justify-between gap-3 px-6 py-4 text-left transition-colors hover:bg-ink-300/55 ${
                index > 0 ? "border-t border-border/50 sm:border-l sm:border-t-0" : ""
              } ${plan.highlighted ? "bg-primary-300/5" : ""}`}
            >
              <span className="min-w-0">
                <span className="block text-3xs font-semibold uppercase tracking-wide text-txt-4">{plan.name}</span>
                <span className="mt-1 block truncate font-display text-base font-bold text-txt-1">{plan.price}</span>
              </span>
              <ArrowRight size={15} className="shrink-0 text-txt-4 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-300" />
            </button>
          ))}
        </div>
      </section>

      {open ? <UpgradePlanDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
