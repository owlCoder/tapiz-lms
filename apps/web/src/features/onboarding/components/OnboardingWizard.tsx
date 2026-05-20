import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useMySubjects } from "../../../features/subjects/hooks/useSubjectQueries";
import { ProgressBar } from "./ProgressBar";
import { WelcomeStep } from "./steps/WelcomeStep";
import { SubjectStep } from "./steps/SubjectStep";
import { StudentsStep } from "./steps/StudentsStep";
import { SessionStep } from "./steps/SessionStep";
import { QrStep } from "./steps/QrStep";
import { ChevronLeft } from "../../../shared/components/icons";
import { STEPS } from "../../../constants/OnboardingSteps";
import { StepStrip } from "./steps/StepStrip";
import { ONBOARDING_KEY } from "../../../constants/OnboardingSteps";

export interface OnboardingWizardProps {
  open: boolean;
  onClose: () => void;
}

export function OnboardingWizard({ open, onClose }: OnboardingWizardProps) {
  const { t } = useTranslation("onboarding");
  const { data: subjects = [] } = useMySubjects();

  const [stepIndex, setStepIndex] = useState(0);
  const [createdSubjectId, setCreatedSubjectId] = useState<number | null>(null);
  const [createdSubjectName, setCreatedSubjectName] = useState<string | null>(null);
  const [, setCreatedSessionId] = useState<number | null>(null);

  const existingSubject = subjects[0];

  const finish = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    onClose();
  };

  if (!open) return null;

  const totalSteps = STEPS.length;
  const step = STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const StepIcon = step.icon;

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,0.55)", backdropFilter: "blur(5px)" }}
    >
      <div
        className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        <StepStrip current={stepIndex} />

        <div className="px-6 pt-5 pb-4 flex items-start justify-between">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center shrink-0">
              <StepIcon size={18} className="text-primary-600" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest text-primary-500 mb-0.5">
                {t("step", { index: stepIndex + 1, total: totalSteps })}
              </p>
              <h3 className="text-base font-semibold text-gray-900 leading-tight">{t(`steps.${step.id}.title`)}</h3>
              <p className="text-xs text-gray-500 mt-0.5 leading-snug">{t(`steps.${step.id}.subtitle`)}</p>
            </div>
          </div>
        </div>

        <div className="px-6 pb-2">
          {step.id === "welcome" && <WelcomeStep onNext={() => setStepIndex(1)} />}
          {step.id === "subject" && (
            <SubjectStep
              existingSubjectId={existingSubject?.id}
              existingSubjectName={existingSubject?.name}
              onNext={(id, name) => {
                setCreatedSubjectId(id);
                setCreatedSubjectName(name);
                setStepIndex(2);
              }}
            />
          )}
          {step.id === "students" && (
            <StudentsStep
              subjectName={createdSubjectName ?? existingSubject?.name ?? "predmet"}
              onNext={() => setStepIndex(3)}
            />
          )}
          {step.id === "session" && (
            <SessionStep
              subjectId={createdSubjectId ?? existingSubject?.id ?? 0}
              subjectName={createdSubjectName ?? existingSubject?.name ?? "predmet"}
              onNext={(sessionId) => {
                setCreatedSessionId(sessionId);
                setStepIndex(4);
              }}
            />
          )}
          {step.id === "qr" && <QrStep onFinish={finish} />}
        </div>

        <div className="px-6 pb-5 pt-3 flex items-center justify-between border-t border-gray-100 mt-2">
          <ProgressBar current={stepIndex} total={totalSteps} />
          <div className="flex items-center gap-3 ml-4 shrink-0">
            {!isFirst && !isLast && (
              <button
                onClick={() => setStepIndex((i) => i - 1)}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                <ChevronLeft size={13} /> {t("back")}
              </button>
            )}
            {isFirst && (
              <button
                onClick={finish}
                className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                {t("skip")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}