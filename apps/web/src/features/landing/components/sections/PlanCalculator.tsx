import { useMemo, useState } from "react";
import { Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { usePlanData } from "../../../plan/models/planData";
import { usePlanCatalog } from "../../../plan/hooks/usePlanCatalog";
import { FALLBACK_PLAN_CATALOG, type PlanType } from "../../../plan/models/planConfig";
import { LandingButton } from "../primitives/LandingButton";

const MAX_SLIDER_SUBJECTS = 20;

/**
 * Picks the cheapest plan whose `maxSubjects` limit covers `subjectCount`.
 * `maxSubjects: null` means unlimited (institution/Campus tier).
 */
function matchPlan(subjectCount: number, limits: Record<PlanType, { maxSubjects: number | null }>): PlanType {
  const order: PlanType[] = ["starter", "pro", "institution"];
  for (const type of order) {
    const max = limits[type]?.maxSubjects;
    if (max === null || max === undefined || subjectCount <= max) return type;
  }
  return "institution";
}

export function PlanCalculator() {
  const { t } = useNamespace("landing");
  const plans = usePlanData();
  const { data: catalog } = usePlanCatalog();
  const limits = catalog?.limits ?? FALLBACK_PLAN_CATALOG.limits;

  const [subjectCount, setSubjectCount] = useState(2);

  const matchedType = useMemo(() => matchPlan(subjectCount, limits), [subjectCount, limits]);
  const matchedPlan = plans.find((plan) => plan.type === matchedType) ?? plans[0];
  const isAboveAllTiers = subjectCount > MAX_SLIDER_SUBJECTS;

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
