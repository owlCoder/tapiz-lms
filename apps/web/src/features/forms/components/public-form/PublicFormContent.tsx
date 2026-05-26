import { Alert, Check, Clock, LogoMark } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import type { Form } from "../../models";
import { PublicFormQuestionField } from "./PublicFormQuestionField";
import type { PublicFormAnswers, PublicFormErrors } from "./types";
import { formatPublicFormDateTime } from "./utils";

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
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-xl space-y-4">
        {form.closeAt && (
          <div className="flex items-center gap-2.5 rounded-xl border border-primary-700 bg-primary-100 px-4 py-3 text-sm text-primary-700">
            <Clock size={14} className="shrink-0" />
            <span>{openUntilLabel} <strong>{formatPublicFormDateTime(form.closeAt)}</strong></span>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="h-2 bg-[linear-gradient(90deg,var(--color-primary-700),var(--color-primary-500))]" />
          <div className="px-6 py-5">
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--color-primary-700),var(--color-primary-500))]">
                <LogoMark size={32} className="text-white" />
              </div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">Tapiz · Forme</p>
            </div>
            <h1 className="text-xl font-bold text-gray-900">{form.title}</h1>
            {form.description && <p className="mt-1.5 text-sm leading-relaxed text-gray-500">{form.description}</p>}
          </div>
        </div>

        {(form.questions ?? []).map((question, index) => (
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
          <div className="flex items-start gap-2.5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
            <Alert size={14} className="mt-0.5 shrink-0" /> {submitError}
          </div>
        )}

        <Button variant="primary" fullWidth size="lg" loading={submitting} onClick={onSubmit} icon={<Check size={15} />}>
          {submitting ? submittingLabel : submitLabel}
        </Button>

        <p className="pb-6 text-center text-xs italic text-primary-700">
          Tapiz · Tapiz Labs &copy; {new Date().getFullYear()} · Sva prava zadržana.
        </p>
      </div>
    </div>
  );
}
