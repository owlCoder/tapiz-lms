import { Info, Check, Clock } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { EcosystemLogoMark } from "../../../../shared/components/ui/EcosystemLogoMark";
import type { Form } from "../../models";
import { PublicFormQuestionField } from "./PublicFormQuestionField";
import type { PublicFormAnswers, PublicFormErrors } from "./types";
import { evaluateCondition, formatPublicFormDateTime } from "./utils";

type PublicFormContentProps = {
  answers: PublicFormAnswers;
  errors: PublicFormErrors;
  form: Form;
  numberPlaceholder: string;
  selectPlaceholder: string;
  submitError: string;
  submitLabel: string;
  submitting: boolean;
  submittingLabel: string;
  textPlaceholder: string;
  openUntilLabel: string;
  onAnswerChange: (questionId: number, value: string | string[]) => void;
  onSubmit: () => void;
};

export function PublicFormContent({
  answers,
  errors,
  form,
  numberPlaceholder,
  selectPlaceholder,
  submitError,
  submitLabel,
  submitting,
  submittingLabel,
  textPlaceholder,
  openUntilLabel,
  onAnswerChange,
  onSubmit,
}: PublicFormContentProps) {
  return (
    <div className="min-h-screen bg-ink-100 px-4 py-10">
      <div className="mx-auto max-w-xl space-y-4">
        {form.closeAt && (
          <div className="flex items-center gap-2.5 rounded-xl border border-primary-300 bg-primary-300/15 px-4 py-3 text-sm text-primary-300">
            <Clock size={14} className="shrink-0" />
            <span>{openUntilLabel} <strong>{formatPublicFormDateTime(form.closeAt)}</strong></span>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-border bg-ink-100 shadow-sm">
          <div className="h-2 bg-[linear-gradient(90deg,var(--color-primary-300),var(--color-primary-500))]" />
          <div className="px-6 py-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--color-primary-300),var(--color-primary-500))] text-white">
                <EcosystemLogoMark variant="lms" size={32} tone="mono" />
              </div>
              <p className="text-[11px] font-semibold text-txt-3">Tapiz · Forme</p>
            </div>
            <h1 className="text-xl font-bold text-txt-1">{form.title}</h1>
            {form.description && <p className="mt-1.5 text-sm leading-relaxed text-txt-2">{form.description}</p>}
          </div>
        </div>

        {(form.questions ?? [])
          .filter((question) => evaluateCondition(question.condition, answers))
          .map((question, index) => (
            <PublicFormQuestionField
              key={question.id ?? index}
              answer={question.id ? answers[question.id] : undefined}
              error={question.id ? errors[question.id] : undefined}
              index={index}
              question={question}
              textPlaceholder={textPlaceholder}
              numberPlaceholder={numberPlaceholder}
              selectPlaceholder={selectPlaceholder}
              onAnswerChange={onAnswerChange}
            />
          ))}

        {submitError && (
          <div className="flex items-start gap-2.5 rounded-xl border border-warn/20 bg-warn/10 px-4 py-3 text-sm text-warn">
            <Info size={14} className="mt-0.5 shrink-0" /> {submitError}
          </div>
        )}

        <Button variant="primary" fullWidth size="lg" loading={submitting} onClick={onSubmit} icon={<Check size={15} />}>
          {submitting ? submittingLabel : submitLabel}
        </Button>

        <p className="pb-6 text-center text-xs italic text-primary-300">
          Tapiz · Tapiz Labs &copy; {new Date().getFullYear()} · Sva prava zadržana.
        </p>
      </div>
    </div>
  );
}

