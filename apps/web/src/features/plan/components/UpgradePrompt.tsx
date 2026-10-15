import { useState, type ReactNode } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import {
  ArrowRight,
  Bell,
  Button,
  CheckCircle,
  ClipboardCheck,
  CreditCard,
  FileText,
  FlaskConical,
  Folder,
  FormIcon,
  Mail,
  Megaphone,
  NavAnalytics,
  Presentation,
  Report,
  Table,
} from "@tapizlabs/ui";
import { FALLBACK_PLAN_CATALOG, type FeatureKey, type PlanType } from "../models/planConfig";
import { usePlanData } from "../models/planData";
import { usePlanCatalog } from "../hooks/usePlanCatalog";
import { UpgradePlanDialog } from "./UpgradePlanDialog";

/** Glyph per gated feature; anything not listed falls back to the generic plan icon. */
const FEATURE_ICONS: Partial<Record<FeatureKey, (size: number) => ReactNode>> = {
  analytics: (s) => <NavAnalytics size={s} />,
  decks: (s) => <Presentation size={s} />,
  documents: (s) => <FileText size={s} />,
  forms: (s) => <FormIcon size={s} />,
  mail: (s) => <Mail size={s} />,
  materials: (s) => <Folder size={s} />,
  posts: (s) => <Megaphone size={s} />,
  quizzes: (s) => <ClipboardCheck size={s} />,
  notifications: (s) => <Bell size={s} />,
  practical_activities: (s) => <FlaskConical size={s} />,
  absence_reports: (s) => <Report size={s} />,
  csv_export: (s) => <Table size={s} />,
};

const UPGRADE_ORDER: PlanType[] = ["pro", "institution"];

/**
 * Locked-feature state shown by PlanGate. Mail-style composition (see design-guidelines.md):
 * a standalone themed glyph for the locked feature, a title naming the feature and the plan that
 * unlocks it, one short explanation and a single primary action, with the plan contents in a
 * separate side rail on wide screens.
 */
export function UpgradePrompt({ feature }: { feature: FeatureKey }) {
  const { t } = useNamespace("dashboard");
  const [open, setOpen] = useState(false);
  const plans = usePlanData();
  const { data: catalog } = usePlanCatalog();
  const limits = catalog?.limits ?? FALLBACK_PLAN_CATALOG.limits;

  const unlockType =
    UPGRADE_ORDER.find((type) => {
      const features = limits[type]?.features ?? [];
      return features.includes("*") || features.includes(feature);
    }) ?? "institution";
  const unlockPlan = plans.find((plan) => plan.type === unlockType) ?? plans[plans.length - 1];

  const featureName = t(`plan.features.${feature}.name`, { defaultValue: "" });
  const featureDesc = t(`plan.features.${feature}.desc`, { defaultValue: "" });
  const icon = FEATURE_ICONS[feature] ?? ((s: number) => <CreditCard size={s} />);
  const title = featureName
    ? t("plan.upgradePrompt.featureTitle", { feature: featureName, plan: unlockPlan.name })
    : t("plan.upgradePrompt.title");

  return (
    <>
      <section className="relative isolate w-full overflow-hidden rounded-2xl border border-border/60 bg-ink-200 shadow-sm">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-10 -left-8 -z-10 -rotate-10 text-primary-300 opacity-6"
        >
          {icon(180)}
        </span>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(19rem,0.62fr)]">
          <div className="flex flex-col items-center px-6 py-12 text-center sm:px-10 lg:py-16">
            <span className="text-primary-300">{icon(44)}</span>
            <p className="mt-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-txt-3">
              <span aria-hidden="true" className="h-px w-4 bg-current" />
              {t("plan.upgradePrompt.eyebrow")}
            </p>
            <h2 className="mt-3 max-w-xl text-balance font-display text-2xl font-semibold tracking-tight text-txt-1 sm:text-3xl">
              {title}
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-txt-2">
              {featureDesc || t("plan.upgradePrompt.subtitle")}
            </p>
            <div className="mt-7">
              <Button variant="primary" size="md" iconRight={<ArrowRight size={16} />} onClick={() => setOpen(true)}>
                {t("plan.upgradePrompt.cta")}
              </Button>
            </div>
          </div>

          <aside className="flex flex-col border-t border-border/60 bg-ink-300/50 p-6 sm:p-8 lg:border-l lg:border-t-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-txt-1">
                  {t("plan.upgradePrompt.railTitle", { plan: unlockPlan.name })}
                </p>
                {unlockPlan.desc ? <p className="mt-1 text-xs text-txt-3">{unlockPlan.desc}</p> : null}
              </div>
              {unlockPlan.badge ? (
                <span className="shrink-0 rounded-full border border-good/25 bg-good/8 px-2.5 py-0.5 text-xs font-semibold text-good">
                  {unlockPlan.badge}
                </span>
              ) : null}
            </div>

            <ul className="mt-5 grid gap-2">
              {unlockPlan.features.slice(0, 6).map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-txt-2">
                  <CheckCircle size={15} className="mt-0.5 shrink-0 text-primary-300" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto flex items-end justify-between gap-3 border-t border-border/60 pt-5">
              <div className="leading-tight">
                <p className="font-display text-xl font-semibold text-txt-1">{unlockPlan.price}</p>
                {unlockPlan.period ? <p className="mt-1 text-xs text-txt-3">{unlockPlan.period}</p> : null}
              </div>
              <span className="text-xs font-semibold uppercase tracking-widest text-txt-3">{unlockPlan.name}</span>
            </div>
          </aside>
        </div>
      </section>

      {open ? <UpgradePlanDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
