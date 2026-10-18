import { useTranslation } from "react-i18next";
import { STEPS } from "../../../../constants/OnboardingSteps";

export function StepStrip({ current }: { current: number }) {
  const { t } = useTranslation("onboarding");

  return (
    <div className="flex items-center gap-0 border-b border-border">
      {STEPS.map((step, i) => {
        const Icon = step.icon;
        const isActive = i === current;
        const isDone = i < current;
        return (
          <div
            key={step.id}
            className={`flex-1 flex flex-col items-center py-3 text-3xs font-medium gap-1 transition-colors ${
              isActive
                ? "text-primary-300 border-b-2 border-(--tapiz-selected-border)"
                : isDone
                  ? "text-primary-400"
                  : "text-txt-3"
            }`}
          >
            <Icon size={14} />
            <span className="hidden sm:block">{t(`steps.${step.id}.title`)}</span>
          </div>
        );
      })}
    </div>
  );
}
