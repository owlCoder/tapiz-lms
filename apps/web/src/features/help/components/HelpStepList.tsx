import { useTranslation } from "react-i18next";
import { ChevronRight } from "@tapizlabs/ui";
import type { HelpStep } from "../models/resolveSteps";

export function HelpStepList({ steps, index, onPick }: { steps: readonly HelpStep[]; index: number; onPick: (index: number) => void }) {
  const { t } = useTranslation("help");
  return (
    <ul className="help-list">
      {steps.map((step, at) => (
        <li key={step.topic}>
          <button type="button" aria-current={at === index ? "step" : undefined} onClick={() => onPick(at)}>
            <span>{t(`pages.${step.topic}.title`)}</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}
