import { useTranslation } from "react-i18next";
import { STEPS } from "../../../../constants/OnboardingSteps";

export function StepStrip({ current }: { current: number }) {
  const { t } = useTranslation("onboarding");

  return (
    <div className="flex items-center gap-0 border-b border-gray-100">
      {STEPS.map((step, i) => {
        const Icon = step.icon;
        const isActive = i === current;
        const isDone = i < current;
        return (
          <div
            key={step.id}
            className={`flex-1 flex flex-col items-center py-3 text-[10px] font-medium gap-1 transition-colors ${
              isActive
                ? "text-primary-700 border-b-2 border-primary-600"
                : isDone
                  ? "text-primary-400"
                  : "text-gray-300"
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
