import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useMySubjects } from "../../../features/subjects";
import { ProgressBar } from "./ProgressBar";
import { WelcomeStep } from "./steps/WelcomeStep";
import { SubjectStep } from "./steps/SubjectStep";
import { StudentsStep } from "./steps/StudentsStep";
import { SessionStep } from "./steps/SessionStep";
import { QrStep } from "./steps/QrStep";
import { ChevronLeft } from "@tapizlabs/ui";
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
  const titleId = useId();
  const subtitleId = useId();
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

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === "Escape") finish(); };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const totalSteps = STEPS.length;
  const step = STEPS[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;
  const StepIcon = step.icon;

  return createPortal(
    <div
      className="fixed inset-0 z-200 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "color-mix(in srgb, var(--color-ink-000) 58%, transparent)", backdropFilter: "blur(8px)" }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        className="relative isolate w-full overflow-hidden rounded-t-2xl border border-border/65 bg-ink-200 shadow-(--tapiz-shadow-lg) sm:max-w-lg sm:rounded-2xl"
        style={{ animation: "var(--animate-scale-in)" }}
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden text-primary-300">
          <StepIcon className="absolute -right-7 -top-7 h-28 w-28 rotate-12 opacity-[0.06]" strokeWidth={0.8} />
          <StepIcon className="absolute -bottom-10 -left-8 h-24 w-24 -rotate-12 opacity-[0.04]" strokeWidth={0.8} />
        </div>

        <div className="relative z-10"><StepStrip current={stepIndex} /></div>

        <div className="relative z-10 flex items-start justify-between border-b border-border/55 px-6 pb-4 pt-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-tint-lavender flex items-center justify-center shrink-0">
              <StepIcon size={18} className="text-primary-300" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-primary-300 mb-0.5">
                {t("step", { index: stepIndex + 1, total: totalSteps })}
              </p>
              <h3 id={titleId} className="font-display text-base font-semibold leading-tight text-txt-1">{t(`steps.${step.id}.title`)}</h3>
              <p id={subtitleId} className="mt-0.5 text-[13px] leading-relaxed text-txt-3">{t(`steps.${step.id}.subtitle`)}</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 px-6 pb-2 pt-4">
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

        <div className="relative z-10 mt-2 flex items-center justify-between border-t border-border/55 px-6 pb-5 pt-4">
          <ProgressBar current={stepIndex} total={totalSteps} />
          <div className="flex items-center gap-3 ml-4 shrink-0">
            {!isFirst && !isLast && (
              <button
                onClick={() => setStepIndex((i) => i - 1)}
                className="flex items-center gap-1 text-xs text-txt-3 hover:text-txt-2 transition-colors"
              >
                <ChevronLeft size={13} /> {t("back")}
              </button>
            )}
            {isFirst && (
              <button
                onClick={finish}
                className="text-xs text-txt-3 hover:text-txt-2 transition-colors"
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
