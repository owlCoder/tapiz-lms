import { Input, Switch } from "@tapizlabs/ui";
import type { QuizFormState } from "./types";
import { DateTimeField } from "../../../../../../shared/components/ui/date/DateTimeField";

interface QuizGeneralSectionProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  form: QuizFormState;
  setForm: React.Dispatch<React.SetStateAction<QuizFormState>>;
  mode: "create" | "edit" | "duplicate";
}

/** A labelled form control. Keeps the label/field/hint rhythm identical across every row. */
function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 flex items-baseline gap-1 text-xs font-semibold text-txt-3">
        {label}
        {required ? <span className="text-warn">*</span> : null}
        {hint ? <span className="font-normal normal-case text-txt-4">{hint}</span> : null}
      </label>
      {children}
    </div>
  );
}

export function QuizGeneralSection({ t, form, setForm, mode }: QuizGeneralSectionProps) {
  const patch = (values: Partial<QuizFormState>) =>
    setForm((currentForm) => ({ ...currentForm, ...values }));

  return (
    <div className="space-y-4">
      <Field label={t("quiz.titleLabel")}>
        <Input
          autoFocus
          value={form.title}
          onChange={(event) => patch({ title: event.target.value })}
          placeholder={t("quiz.titlePlaceholder")}
        />
      </Field>

      {/* Both bounds are required, so an empty one is marked invalid rather than silently accepted. */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("quiz.opensAt")} required>
          <DateTimeField
            value={form.opensAt}
            invalid={!form.opensAt}
            onChange={(opensAt) => patch({ opensAt })}
          />
        </Field>
        <Field label={t("quiz.closesAt")} required>
          <DateTimeField
            value={form.closesAt}
            invalid={!form.closesAt}
            defaultTime="23:59"
            onChange={(closesAt) => patch({ closesAt })}
          />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t("quiz.durationLabel")}>
          <Input
            type="number"
            min={1}
            value={form.durationMinutes}
            onChange={(event) => patch({ durationMinutes: event.target.value })}
            placeholder={t("quiz.durationPlaceholder")}
          />
        </Field>
        <Field label={t("quiz.maxAttemptsLabel")}>
          <Input
            type="number"
            min={1}
            value={form.maxAttempts}
            onChange={(event) => patch({ maxAttempts: event.target.value })}
          />
        </Field>
        <Field label={t("quiz.penaltyLabelShort")} hint="(%)">
          <Input
            type="number"
            min={0}
            max={100}
            step={5}
            value={form.penaltyPercent}
            onChange={(event) => patch({ penaltyPercent: event.target.value })}
            placeholder={t("quiz.penaltyPlaceholder")}
          />
        </Field>
      </div>

      {/*
        Switches rather than checkboxes: each of these takes effect on its own the moment the quiz
        is saved, so they are settings, not items being picked off a list. Every switch carries its
        own description instead of a hint that appears only once toggled — an assistant deciding
        whether to turn something on is exactly the person who needs the explanation, and hiding it
        until after the decision is backwards.
      */}
      <div>
        <p className="mb-1.5 text-xs font-semibold text-txt-3">{t("quiz.optionsSection")}</p>
        <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">

        <div className="px-4 py-3">
          <Switch
            label={t("quiz.shuffleQuestions")}
            description={t("quiz.shuffleQuestionsHint")}
            checked={form.shuffleQuestions}
            onChange={(checked) => patch({ shuffleQuestions: checked })}
          />
        </div>
        <div className="px-4 py-3">
          <Switch
            label={t("quiz.shuffleOptions")}
            description={t("quiz.shuffleOptionsHint")}
            checked={form.shuffleOptions}
            onChange={(checked) => patch({ shuffleOptions: checked })}
          />
        </div>
        <div className="px-4 py-3">
          <Switch
            label={t("quiz.showDetailedResults")}
            description={t("quiz.showDetailedResultsHint")}
            checked={form.showDetailedResults}
            onChange={(checked) => patch({ showDetailedResults: checked })}
          />
        </div>
        <div className="px-4 py-3">
          <Switch
            label={t("quiz.isPractice")}
            description={t("quiz.isPracticeHint")}
            checked={form.isPractice}
            // Practice quizzes are ungraded, so clear the score-column link here too. The API
            // enforces this as well; doing it in the form keeps the UI from showing a linked
            // column that will not be honored.
            onChange={(checked) => patch({ isPractice: checked, scoreColumnId: checked ? null : form.scoreColumnId })}
          />
        </div>
        <div className="px-4 py-3">
          <Switch
            label={t("quiz.lockdownMode")}
            description={t("quiz.lockdownModeHint")}
            checked={form.lockdownMode}
            onChange={(checked) => patch({ lockdownMode: checked })}
          />
        </div>

        {/*
          A switch, not two segments. There are only ever two values, and framing it as "show the
          results as soon as a student submits" makes the off state say what it actually does
          (hold them until the quiz closes) instead of making the assistant compare two labels.
          It also sits among five other switches, so a lone segmented control read as a different
          kind of setting than it is.
        */}
        <div className="px-4 py-3">
          <Switch
            label={t("quiz.resultsVisible")}
            description={
              form.showResultsAfter === "submission"
                ? t("quiz.resultsVisibleOnHint")
                : t("quiz.resultsVisibleOffHint")
            }
            checked={form.showResultsAfter === "submission"}
            onChange={(checked) => patch({ showResultsAfter: checked ? "submission" : "closing" })}
          />
        </div>
        </div>
      </div>

      {mode === "edit" && (
        <p className="text-xs text-txt-4">
          {t("quiz.editedSelected", { count: form.selectedQuestionIds.length })}
        </p>
      )}
    </div>
  );
}
