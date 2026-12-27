import { useMemo, useState } from "react";
import { ArrowLeft, Button, Check, FormError, Send } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useStudentFormView, useMyFormResponse, useSubmitStudentForm } from "../../hooks/useFormQueries";
import { PublicFormQuestionField } from "../public-form/PublicFormQuestionField";
import { ReadOnlyAnswerField } from "../responses/detail-modal/ReadOnlyAnswerField";
import { evaluateCondition } from "../public-form/utils";
import type { PublicFormAnswers, PublicFormErrors } from "../public-form/types";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

interface StudentFormFillProps {
  formId: number;
  subjectId: number;
  onBack: () => void;
}

/** Fill (or, when already submitted, review) one subject-linked form as a student. */
export function StudentFormFill({ formId, subjectId, onBack }: StudentFormFillProps) {
  const { t } = useNamespace("forms");
  const { resolveApiError } = useApiError();

  const { data: form, isLoading } = useStudentFormView(formId);
  const { data: myResponse } = useMyFormResponse(formId);
  const submit = useSubmitStudentForm(formId, subjectId);

  const [answers, setAnswers] = useState<PublicFormAnswers>({});
  const [errors, setErrors] = useState<PublicFormErrors>({});

  const questions = useMemo(() => form?.questions ?? [], [form]);
  // After a fresh submit, or if the student already responded, show the read-only answer.
  const submitted = myResponse ?? (submit.isSuccess ? { answers } : null);

  const back = (
    <button
      type="button"
      onClick={onBack}
      className="mb-2 flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-semibold text-txt-3 transition-colors hover:text-txt-1"
    >
      <ArrowLeft size={14} /> {t("student.backToList")}
    </button>
  );

  if (isLoading || !form) {
    return (
      <div>
        {back}
        <PageLoadingState />
      </div>
    );
  }

  if (submitted) {
    return (
      <div>
        {back}
        <div className="space-y-4 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow) sm:p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary-300">
            <Check size={16} /> {t("student.submittedThanks")}
          </div>
          <h3 className="text-base font-bold text-txt-1">{form.title}</h3>
          <p className="text-xs font-semibold text-txt-4">{t("student.yourAnswer")}</p>
          <div className="space-y-4">
            {questions
              .filter((q) => evaluateCondition(q.condition, submitted.answers))
              .map((q) => (
                <ReadOnlyAnswerField
                  key={q.id}
                  question={{ id: q.id!, label: q.label, type: q.type, required: q.required, options: q.options as string[] | undefined, position: q.position ?? 0 }}
                  answer={submitted.answers[String(q.id)]}
                  noAnswerLabel={t("modal.noAnswer")}
                />
              ))}
          </div>
        </div>
      </div>
    );
  }

  const onAnswerChange = (questionId: number, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [String(questionId)]: value }));
    setErrors((prev) => {
      if (!prev[String(questionId)]) return prev;
      const next = { ...prev };
      delete next[String(questionId)];
      return next;
    });
  };

  const validate = (): boolean => {
    const next: PublicFormErrors = {};
    for (const q of questions) {
      if (!q.required || !q.id || !evaluateCondition(q.condition, answers)) continue;
      const v = answers[String(q.id)];
      const empty = v == null || (Array.isArray(v) ? v.length === 0 : String(v).trim() === "");
      if (empty) next[String(q.id)] = t("student.required");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = () => {
    if (!validate()) return;
    submit.mutate(answers);
  };

  return (
    <div>
      {back}
      <div className="space-y-4 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow) sm:p-5">
        <div>
          <h3 className="text-base font-bold text-txt-1">{form.title}</h3>
          {form.description && <p className="mt-1 text-sm leading-relaxed text-txt-2">{form.description}</p>}
        </div>

        <div className="space-y-3">
          {questions.map((q, i) =>
            evaluateCondition(q.condition, answers) ? (
              <PublicFormQuestionField
                key={q.id}
                answer={answers[String(q.id)]}
                error={q.id ? errors[String(q.id)] : undefined}
                index={i}
                question={q}
                textPlaceholder={t("student.textPlaceholder")}
                numberPlaceholder={t("student.numberPlaceholder")}
                selectPlaceholder={t("student.selectPlaceholder")}
                onAnswerChange={onAnswerChange}
              />
            ) : null,
          )}
        </div>

        {submit.isError && <FormError message={resolveApiError(submit.error, t("student.submitError"))} />}

        <Button
          type="button"
          variant="primary"
          className="w-full"
          icon={<Send size={14} />}
          loading={submit.isPending}
          onClick={onSubmit}
        >
          {submit.isPending ? t("student.submitting") : t("student.submit")}
        </Button>
      </div>
    </div>
  );
}
