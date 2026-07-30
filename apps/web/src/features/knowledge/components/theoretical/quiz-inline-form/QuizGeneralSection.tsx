import { Checkbox } from "@tapizlabs/ui";
import type { QuizFormState } from "./types";

interface QuizGeneralSectionProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  form: QuizFormState;
  setForm: React.Dispatch<React.SetStateAction<QuizFormState>>;
  mode: "create" | "edit" | "duplicate";
}

export function QuizGeneralSection({ t, form, setForm, mode }: QuizGeneralSectionProps) {
  return (
    <>
      <div>
        <label className="mb-1.5 block text-xs font-semibold text-txt-3">
          {t("quiz.titleLabel")}
        </label>
        <input
          autoFocus
          value={form.title}
          onChange={(event) => setForm((currentForm) => ({ ...currentForm, title: event.target.value }))}
          className="rounded-sm w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          placeholder={t("quiz.titlePlaceholder")}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("quiz.opensAt")} <span className="text-danger">*</span>
          </label>
          <input
            type="datetime-local"
            value={form.opensAt}
            onChange={(event) => setForm((currentForm) => ({ ...currentForm, opensAt: event.target.value }))}
            className={`w-full border bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none ${
              form.opensAt ? "border-border-hi" : "border-danger"
            }`}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("quiz.closesAt")} <span className="text-danger">*</span>
          </label>
          <input
            type="datetime-local"
            value={form.closesAt}
            onChange={(event) => setForm((currentForm) => ({ ...currentForm, closesAt: event.target.value }))}
            className={`w-full border bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none ${
              form.closesAt ? "border-border-hi" : "border-danger"
            }`}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("quiz.durationLabel")}
          </label>
          <input
            type="number"
            min={1}
            value={form.durationMinutes}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, durationMinutes: event.target.value }))
            }
            placeholder={t("quiz.durationPlaceholder")}
            className="rounded-sm w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("quiz.maxAttemptsLabel")}
          </label>
          <input
            type="number"
            min={1}
            value={form.maxAttempts}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, maxAttempts: event.target.value }))
            }
            className="rounded-sm w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-txt-3">
            {t("quiz.penaltyLabelShort")}{" "}
            <span className="ml-1 normal-case font-normal text-txt-4">(%)</span>
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            value={form.penaltyPercent}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, penaltyPercent: event.target.value }))
            }
            placeholder={t("quiz.penaltyPlaceholder")}
            className="rounded-sm w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          />
        </div>
      </div>

      {/* Opcije kviza */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-ink-300/40 p-3">
        <p className="text-xs font-semibold text-txt-3">{t("quiz.optionsSection")}</p>

        <div className="flex flex-wrap gap-x-5 gap-y-2.5">
          <Checkbox
            label={t("quiz.shuffleQuestions")}
            checked={form.shuffleQuestions}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, shuffleQuestions: event.target.checked }))
            }
          />
          <Checkbox
            label={t("quiz.shuffleOptions")}
            checked={form.shuffleOptions}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, shuffleOptions: event.target.checked }))
            }
          />
          <Checkbox
            label={t("quiz.showDetailedResults")}
            checked={form.showDetailedResults}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, showDetailedResults: event.target.checked }))
            }
          />
          <Checkbox
            label={t("quiz.isPractice")}
            checked={form.isPractice}
            onChange={(event) =>
              // Practice quizzes are ungraded, so clear the score-column link here too. The API
              // enforces this as well; doing it in the form keeps the UI from showing a linked
              // column that will not be honored.
              setForm((currentForm) => ({
                ...currentForm,
                isPractice: event.target.checked,
                scoreColumnId: event.target.checked ? null : currentForm.scoreColumnId,
              }))
            }
          />
          <Checkbox
            label={t("quiz.lockdownMode")}
            checked={form.lockdownMode}
            onChange={(event) =>
              setForm((currentForm) => ({ ...currentForm, lockdownMode: event.target.checked }))
            }
          />
        </div>

        {form.isPractice && (
          <p className="text-2xs text-txt-3">{t("quiz.isPracticeHint")}</p>
        )}

        {form.lockdownMode && (
          <p className="text-2xs text-txt-3">{t("quiz.lockdownModeHint")}</p>
        )}

        <div className="space-y-2 pt-1">
          <label className="block text-xs font-semibold text-txt-3">
            {t("quiz.resultsVisible")}
          </label>
          <div className="flex flex-wrap gap-2">
            {(["submission", "closing"] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setForm((currentForm) => ({ ...currentForm, showResultsAfter: value }))}
                className={`border px-3 py-1.5 text-xs ${
                  form.showResultsAfter === value
                    ? "border-primary-300 bg-primary-300/10 text-primary-300"
                    : "border-border-hi bg-ink-400 text-txt-3"
                }`}
              >
                {value === "submission" ? t("quiz.afterSubmission") : t("quiz.afterClosing")}
              </button>
            ))}
          </div>
        </div>
      </div>

      {mode === "edit" && (
        <p className="text-xs text-txt-4">
          {t("quiz.editedSelected", { count: form.selectedQuestionIds.length })}
        </p>
      )}
    </>
  );
}
