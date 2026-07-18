import { useMemo, useState } from "react";
import { BarChart, Check, FileText, GraduationCap, Mail, Server, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { usePlanData } from "../../../plan/models/planData";
import { usePlanCatalog } from "../../../plan/hooks/usePlanCatalog";
import { FALLBACK_PLAN_CATALOG, type FeatureKey, type PlanType } from "../../../plan/models/planConfig";
import { LandingButton } from "../primitives/LandingButton";

const MAX_SLIDER_SUBJECTS = 20;

interface AddOn {
  key: FeatureKey;
  icon: typeof Check;
}

const ADD_ONS: AddOn[] = [
  { key: "quizzes", icon: GraduationCap },
  { key: "mail", icon: Mail },
  { key: "analytics", icon: BarChart },
  { key: "byos_storage", icon: Server },
  { key: "sso", icon: Shield },
  { key: "absence_reports", icon: FileText },
];

const PLAN_ORDER: PlanType[] = ["starter", "pro", "institution"];

function planHasFeature(features: readonly (FeatureKey | "*")[], key: FeatureKey): boolean {
  return features.includes("*") || features.includes(key);
}

/**
 * Cheapest plan whose `maxSubjects` covers `subjectCount` AND whose feature list covers
 * every selected add-on — an add-on unavailable on the subject-count match bumps the
 * recommendation up a tier, exactly like a real institution's evaluation would.
 */
function matchPlan(
  subjectCount: number,
  selectedAddOns: FeatureKey[],
  limits: Record<PlanType, { maxSubjects: number | null; features: readonly (FeatureKey | "*")[] }>,
): PlanType {
  for (const type of PLAN_ORDER) {
    const plan = limits[type];
    const withinSubjectLimit = plan?.maxSubjects === null || plan?.maxSubjects === undefined || subjectCount <= plan.maxSubjects;
    const coversAddOns = selectedAddOns.every((key) => planHasFeature(plan?.features ?? [], key));
    if (withinSubjectLimit && coversAddOns) return type;
  }
  return "institution";
}

export function PlanCalculator() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();
  const { data: catalog } = usePlanCatalog();
  const limits = catalog?.limits ?? FALLBACK_PLAN_CATALOG.limits;

  const [subjectCount, setSubjectCount] = useState(2);
  const [selectedAddOns, setSelectedAddOns] = useState<FeatureKey[]>([]);

  const matchedType = useMemo(
    () => matchPlan(subjectCount, selectedAddOns, limits),
    [subjectCount, selectedAddOns, limits],
  );
  const matchedPlan = plans.find((plan) => plan.type === matchedType) ?? plans[0];
  const isAboveAllTiers = subjectCount > MAX_SLIDER_SUBJECTS;
  const sliderPct = (Math.min(subjectCount, MAX_SLIDER_SUBJECTS) / MAX_SLIDER_SUBJECTS) * 100;

  const toggleAddOn = (key: FeatureKey) =>
    setSelectedAddOns((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));

  return (
    <div className="lp-calc-card">
      <div className="lp-calc-input">
        <label htmlFor="lp-calc-range" className="lp-calc-label">
          {t("pricing.calculator.label", { count: subjectCount })}
        </label>
        <input
          id="lp-calc-range"
          type="range"
          min={0}
          max={MAX_SLIDER_SUBJECTS}
          step={1}
          value={Math.min(subjectCount, MAX_SLIDER_SUBJECTS)}
          onChange={(event) => setSubjectCount(Number(event.target.value))}
          className="lp-calc-slider"
          style={{ ["--lp-calc-slider-pct" as string]: `${sliderPct}%` }}
          aria-valuemin={0}
          aria-valuemax={MAX_SLIDER_SUBJECTS}
          aria-valuenow={Math.min(subjectCount, MAX_SLIDER_SUBJECTS)}
        />
        <div className="lp-calc-scale">
          <span>0</span>
          <span>{MAX_SLIDER_SUBJECTS}+</span>
        </div>
        <div className="lp-calc-manual">
          <label htmlFor="lp-calc-number">{t("pricing.calculator.manualLabel")}</label>
          <input
            id="lp-calc-number"
            type="number"
            min={0}
            inputMode="numeric"
            value={subjectCount}
            onChange={(event) => setSubjectCount(Math.max(0, Number(event.target.value) || 0))}
            className="lp-calc-number"
          />
        </div>

        <div className="lp-calc-addons">
          <p className="lp-calc-addons-label">{t("pricing.calculator.addOnsLabel")}</p>
          <div className="lp-calc-addons-grid">
            {ADD_ONS.map(({ key, icon: Icon }) => {
              const active = selectedAddOns.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  className={`lp-calc-addon ${active ? "is-active" : ""}`}
                  onClick={() => toggleAddOn(key)}
                  aria-pressed={active}
                >
                  <span className="lp-calc-addon-icon">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <span className="lp-calc-addon-text">
                    <span className="lp-calc-addon-name">{t(`pricing.calculator.addOns.${key}.name`)}</span>
                    <span className="lp-calc-addon-desc">{t(`pricing.calculator.addOns.${key}.desc`)}</span>
                  </span>
                  <span className="lp-calc-addon-check" aria-hidden="true">
                    <Check size={13} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <article className={`lp-price-card lp-calc-result ${matchedPlan.highlighted ? "is-highlighted" : ""}`}>
        <span className="lp-calc-result-badge">
          {isAboveAllTiers ? t("pricing.calculator.contactBadge") : t("pricing.calculator.matchBadge")}
        </span>
        <span className="lp-price-name">{matchedPlan.name}</span>
        <h3>{matchedPlan.price}</h3>
        {matchedPlan.period && <p className="lp-price-period">{matchedPlan.period}</p>}
        <p className="lp-price-desc">{matchedPlan.desc}</p>
        <ul>
          {matchedPlan.features.map((feature) => (
            <li key={feature}>
              <Check size={14} aria-hidden="true" />
              {feature}
            </li>
          ))}
        </ul>
        <LandingButton
          href={matchedPlan.ctaLink}
          variant={matchedPlan.highlighted ? "primary" : "secondary"}
          className="lp-full-button"
        >
          {matchedPlan.cta}
        </LandingButton>
      </article>
    </div>
  );
}
