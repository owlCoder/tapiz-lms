import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight, Badge, BaseModal, Button, CheckCircle, Surface } from "@tapizlabs/ui";
import type { PlanType } from "../models/planConfig";
import { usePlanData } from "../models/planData";
import type { PlanDef } from "../models/planData";

interface Props {
  onClose: () => void;
}

interface PlanOptionProps {
  plan: PlanDef;
  selected: boolean;
  onSelect: () => void;
}

function PlanOption({ plan, selected, onSelect }: PlanOptionProps) {
  const tabId = `plan-${plan.type}-tab`;

  return (
    <button
      id={tabId}
      type="button"
      role="tab"
      aria-selected={selected}
      aria-controls="selected-plan-panel"
      onClick={onSelect}
      className={`relative min-w-0 overflow-hidden rounded-xl border p-3 text-left outline-none transition-[border-color,background-color,box-shadow,transform] hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-primary-300/45 sm:p-4 ${
        selected
          ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) shadow-sm"
          : "border-border/60 bg-ink-100/45 hover:border-border-hi hover:bg-ink-300/55"
      }`}
    >
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5" style={{ background: plan.accent }} />
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-txt-2">{plan.name}</span>
        {plan.badge ? (
          <span className="hidden truncate text-3xs font-semibold text-primary-300 md:block">{plan.badge}</span>
        ) : null}
      </span>
      <span className="mt-2 hidden truncate font-display text-lg font-bold tracking-tight text-txt-1 sm:block">
        {plan.price}
      </span>
      {plan.period ? <span className="mt-1 hidden truncate text-3xs text-txt-4 sm:block">{plan.period}</span> : null}
    </button>
  );
}

function PlanDetails({ plan }: { plan: PlanDef }) {
  return (
    <Surface
      variant="surface"
      radius="xl"
      padding="lg"
      className="relative overflow-hidden border-border/60"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1" style={{ background: plan.accent }} />

      <div className="grid gap-7 lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.2fr)] lg:items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-bold tracking-tight text-txt-1">{plan.name}</h3>
            {plan.badge ? <Badge variant={plan.highlighted ? "success" : "info"}>{plan.badge}</Badge> : null}
          </div>

          <div className="mt-5 font-display text-3xl font-bold tracking-tight text-txt-1">{plan.price}</div>
          {plan.period ? <p className="mt-1 text-xs text-txt-4">{plan.period}</p> : null}
          <p className="mt-4 max-w-sm text-sm leading-6 text-txt-3">{plan.desc}</p>

        </div>

        <ul className="grid gap-x-5 gap-y-2.5 sm:grid-cols-2" aria-label={plan.name}>
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-xs leading-5 text-txt-2">
              <CheckCircle size={15} className="mt-0.5 shrink-0 text-primary-300" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </div>
    </Surface>
  );
}

export function UpgradePlanDialog({ onClose }: Props) {
  const { t } = useTranslation(["dashboard", "common"]);
  const plans = usePlanData();
  const defaultPlan = plans.find((plan) => plan.highlighted) ?? plans[0];
  const [selectedType, setSelectedType] = useState<PlanType>(defaultPlan.type);
  const selectedPlan = useMemo(
    () => plans.find((plan) => plan.type === selectedType) ?? defaultPlan,
    [defaultPlan, plans, selectedType],
  );
  const followSelectedCta = () => {
    window.location.assign(selectedPlan.ctaLink);
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("plan.dialog.title", { ns: "dashboard" })}
      subtitle={t("plan.dialog.subtitle", { ns: "dashboard" })}
      closeLabel={t("common.close", { ns: "common" })}
      icon={<CheckCircle size={20} />}
      size="2xl"
      xShown
      footer={(
        <>
          <p className="mr-auto hidden text-xs text-txt-4 sm:block">
            {t("plan.dialog.contact", { ns: "dashboard" })}{" "}
            <a
              href="mailto:support@stative.nl"
              className="font-semibold text-primary-300 no-underline transition-opacity hover:opacity-75"
            >
              support@stative.nl
            </a>
          </p>
          <Button
            variant={selectedPlan.type === "starter" ? "primary" : "outline-primary"}
            size="md"
            iconRight={<ArrowRight size={16} />}
            onClick={followSelectedCta}
          >
            {selectedPlan.cta}
          </Button>
        </>
      )}
    >
      <div className="space-y-4">
        <div role="tablist" className="grid grid-cols-3 gap-2 sm:gap-3" aria-label={t("plan.dialog.title", { ns: "dashboard" })}>
          {plans.map((plan) => (
            <PlanOption
              key={plan.type}
              plan={plan}
              selected={plan.type === selectedPlan.type}
              onSelect={() => setSelectedType(plan.type)}
            />
          ))}
        </div>

        <div
          id="selected-plan-panel"
          role="tabpanel"
          aria-labelledby={`plan-${selectedPlan.type}-tab`}
        >
          <PlanDetails plan={selectedPlan} />
        </div>
      </div>
    </BaseModal>
  );
}
