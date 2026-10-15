import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useMySubjects } from "../../../features/subjects";
import { ProgressBar } from "./ProgressBar";
import { WelcomeStep } from "./steps/WelcomeStep";
import { SubjectStep } from "./steps/SubjectStep";
import { StudentsStep } from "./steps/StudentsStep";
import { SessionStep } from "./steps/SessionStep";
import { QrStep } from "./steps/QrStep";
import { BaseModal, Button, ChevronLeft, X } from "@tapizlabs/ui";
import { STEPS } from "../../../constants/OnboardingSteps";
import { StepStrip } from "./steps/StepStrip";
import { ONBOARDING_KEY, ONBOARDING_PROGRESS_KEY } from "../../../constants/OnboardingSteps";

export interface OnboardingWizardProps {
  open: boolean;
  onClose: () => void;
}

interface OnboardingProgress {
  stepIndex: number;
  createdSubjectId: number | null;
  createdSubjectName: string | null;
  createdSessionId: number | null;
}

function readProgress(): OnboardingProgress {
  const fallback: OnboardingProgress = {
    stepIndex: 0,
    createdSubjectId: null,
    createdSubjectName: null,
    createdSessionId: null,
  };
  try {
    const raw = localStorage.getItem(ONBOARDING_PROGRESS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<OnboardingProgress>;
    return {
      stepIndex: typeof parsed.stepIndex === "number" ? parsed.stepIndex : fallback.stepIndex,
      createdSubjectId: parsed.createdSubjectId ?? fallback.createdSubjectId,
      createdSubjectName: parsed.createdSubjectName ?? fallback.createdSubjectName,
      createdSessionId: parsed.createdSessionId ?? fallback.createdSessionId,
    };
  } catch {
    return fallback;
  }
}

export function OnboardingWizard({ open, onClose }: OnboardingWizardProps) {
  const { t } = useTranslation("onboarding");
  const { data: subjects = [] } = useMySubjects();

  const initialProgress = readProgress();
  const [stepIndex, setStepIndex] = useState(initialProgress.stepIndex);
  const [createdSubjectId, setCreatedSubjectId] = useState<number | null>(initialProgress.createdSubjectId);
  const [createdSubjectName, setCreatedSubjectName] = useState<string | null>(initialProgress.createdSubjectName);
  const [createdSessionId, setCreatedSessionId] = useState<number | null>(initialProgress.createdSessionId);

  useEffect(() => {
    localStorage.setItem(
      ONBOARDING_PROGRESS_KEY,
      JSON.stringify({ stepIndex, createdSubjectId, createdSubjectName, createdSessionId }),
    );
  }, [stepIndex, createdSubjectId, createdSubjectName, createdSessionId]);

  const existingSubject = subjects[0];

  const finish = () => {
    localStorage.setItem(ONBOARDING_KEY, "true");
    localStorage.removeItem(ONBOARDING_PROGRESS_KEY);
    onClose();
  };

  if (!open) return null;

  const totalSteps = STEPS.length;
  const step = STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const StepIcon = step.icon;

  return (
    <BaseModal
      isOpen={open}
      onClose={finish}
      title={t(`steps.${step.id}.title`)}
      subtitle={t(`steps.${step.id}.subtitle`)}
      icon={<StepIcon size={20} />}
      size="md"
      xShown={false}
      closeOnBackdrop={false}
      footer={
        <div className="flex w-full items-center justify-between gap-4">
          <ProgressBar current={stepIndex} total={totalSteps} />
          {!isFirst && !isLast && (
            <Button variant="ghost" size="sm" icon={<ChevronLeft size={14} />} onClick={() => setStepIndex((i) => i - 1)}>
              {t("back")}
            </Button>
          )}
          {isFirst && (
            <Button variant="ghost" size="sm" icon={<X size={14} />} onClick={finish}>
              {t("skip")}
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        <StepStrip current={stepIndex} />
        <p className="text-xs font-semibold text-primary-300">
          {t("step", { index: stepIndex + 1, total: totalSteps })}
        </p>
        <div>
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
              subjectName={createdSubjectName ?? existingSubject?.name ?? t("subjectFallback")}
              onNext={() => setStepIndex(3)}
            />
          )}
          {step.id === "session" && (
            <SessionStep
              subjectId={createdSubjectId ?? existingSubject?.id ?? 0}
              subjectName={createdSubjectName ?? existingSubject?.name ?? t("subjectFallback")}
              onNext={(sessionId) => {
                setCreatedSessionId(sessionId);
                setStepIndex(4);
              }}
            />
          )}
          {step.id === "qr" && <QrStep onFinish={finish} />}
        </div>

      </div>
    </BaseModal>
  );
}
