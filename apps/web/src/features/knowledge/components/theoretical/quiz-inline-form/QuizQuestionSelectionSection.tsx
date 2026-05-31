import { Button } from "../../../../../shared/components/ui/forms/Button";
import { Checkbox } from "../../../../../shared/components/ui/forms/Checkbox";
import { Check, Refresh, X } from "../../../../../shared/components/icons";
import type { QuestionBankSummaryDto, QuestionTagDto } from "../../../models/QuestionBank";
import type { QuizFormState } from "./types";

interface QuizQuestionSelectionSectionProps {
  t: (key: string, options?: Record<string, unknown>) => string;
  mode: "create" | "edit" | "duplicate";
  banks: QuestionBankSummaryDto[];
  form: QuizFormState;
  setForm: React.Dispatch<React.SetStateAction<QuizFormState>>;
  selectedBankId: number | null;
  onSelectBank: (bankId: number) => void;
  bankTags: QuestionTagDto[];
  allQuestionsInBank: Array<{ id: number; text: string; points: number }>;
  showTagDistribution: boolean;
  setShowTagDistribution: React.Dispatch<React.SetStateAction<boolean>>;
  tagDistribution: Record<number, string>;
  setTagDistribution: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  onToggleQuestion: (questionId: number) => void;
  onSelectRandom: () => void;
  onSelectAllQuestions: () => void;
  onClearSelectedQuestions: () => void;
  onDrawByTagDistribution: () => void;
}

export function QuizQuestionSelectionSection({
  t,
  mode,
  banks,
  form,
  setForm,
  selectedBankId,
  onSelectBank,
  bankTags,
  allQuestionsInBank,
  showTagDistribution,
  setShowTagDistribution,
  tagDistribution,
  setTagDistribution,
  onToggleQuestion,
  onSelectRandom,
  onSelectAllQuestions,
  onClearSelectedQuestions,
  onDrawByTagDistribution,
}: QuizQuestionSelectionSectionProps) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-txt-3">
        {t("quiz.bankQuestions")}{" "}
        {mode === "edit" && (
          <span className="normal-case font-normal text-txt-4">
            {t("quiz.editedSelected", { count: form.selectedQuestionIds.length })}
          </span>
        )}
      </label>

      {banks.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {banks.map((bank) => (
            <button
              key={bank.id}
              type="button"
              onClick={() => onSelectBank(bank.id)}
              className={`border px-2 py-1 text-xs ${
                selectedBankId === bank.id
                  ? "border-primary-300 bg-primary-300/10 text-primary-300"
                  : "border-border-hi bg-ink-400 text-txt-3"
              }`}
            >
              {bank.name}
            </button>
          ))}
        </div>
      )}

      {banks.length === 0 && (
        <p className="border border-dashed border-border-hi py-3 text-center text-xs text-txt-4">
          {t("quiz.noBanks")}
        </p>
      )}

      {allQuestionsInBank.length > 0 && (
        <>
          <div className="mb-2 flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={allQuestionsInBank.length}
              value={form.randomCount}
              onChange={(event) =>
                setForm((currentForm) => ({ ...currentForm, randomCount: event.target.value }))
              }
              placeholder="N"
              className="w-16 border border-border-hi bg-ink-400 px-2 py-1 text-xs text-txt-1 outline-none"
            />
            <Button size="xs" variant="ghost" icon={<Refresh size={11} />} onClick={onSelectRandom}>
              {t("quiz.randomDraw")}
            </Button>
            <Button size="xs" variant="ghost" icon={<Check size={11} />} onClick={onSelectAllQuestions}>
              {t("quiz.selectAll")}
            </Button>
            <Button size="xs" variant="ghost" icon={<X size={11} />} onClick={onClearSelectedQuestions}>
              {t("quiz.clearAll")}
            </Button>
            {bankTags.length > 0 && (
              <Button
                size="xs"
                variant="ghost"
                onClick={() => setShowTagDistribution((current) => !current)}
              >
                {t("quiz.byTags")}
              </Button>
            )}
          </div>

          {showTagDistribution && bankTags.length > 0 && (
            <div className="mb-2 border border-border-hi px-3 py-2">
              <p className="mb-2 text-xs font-semibold text-txt-3">{t("quiz.tagDistribTitle")}</p>
              {bankTags.map((tag) => (
                <div key={tag.id} className="mb-1 flex items-center gap-2">
                  <span className="min-w-20 text-xs font-semibold" style={{ color: tag.color }}>
                    {tag.name}
                  </span>
                  <input
                    type="number"
                    min={0}
                    className="w-14 border border-border-hi bg-ink-400 px-1.5 py-0.5 text-xs text-txt-1 outline-none"
                    value={tagDistribution[tag.id] ?? ""}
                    onChange={(event) =>
                      setTagDistribution((currentDistribution) => ({
                        ...currentDistribution,
                        [tag.id]: event.target.value,
                      }))
                    }
                    placeholder="0"
                  />
                </div>
              ))}
              <Button
                size="xs"
                variant="ghost"
                icon={<Refresh size={11} />}
                onClick={() => void onDrawByTagDistribution()}
              >
                {t("quiz.tagDistribApply")}
              </Button>
            </div>
          )}

          <div className="max-h-48 space-y-1 overflow-y-auto">
            {allQuestionsInBank.map((question) => {
              const selected = form.selectedQuestionIds.includes(question.id);
              return (
                <label
                  key={question.id}
                  className={`flex cursor-pointer items-start gap-2 border px-3 py-2 ${
                    selected
                      ? "border-primary-300 bg-primary-300/10"
                      : "border-border-hi bg-ink-400"
                  }`}
                >
                  <Checkbox checked={selected} onChange={() => onToggleQuestion(question.id)} />
                  <span className="text-xs text-txt-2">
                    {question.text.length > 80 ? `${question.text.slice(0, 80)}...` : question.text}
                    <span className="ml-1 text-txt-4">({question.points} bod.)</span>
                  </span>
                </label>
              );
            })}
          </div>

          <p className="mt-1 text-xs text-txt-4">
            {t("quiz.selectedCount", {
              selected: form.selectedQuestionIds.length,
              total: allQuestionsInBank.length,
            })}
          </p>

          {form.selectedQuestionIds.length > 1 && (
            <div className="mt-2 flex items-center gap-2">
              <label className="text-xs text-txt-3">{t("quiz.drawCountLabel")}</label>
              <input
                type="number"
                min={1}
                max={form.selectedQuestionIds.length}
                value={form.drawCount}
                onChange={(event) =>
                  setForm((currentForm) => ({ ...currentForm, drawCount: event.target.value }))
                }
                placeholder={t("quiz.drawCountPlaceholder")}
                className="w-20 border border-border-hi bg-ink-400 px-2 py-1 text-xs text-txt-1 outline-none"
              />
              <span className="text-xs text-txt-4">
                {t("quiz.drawCountHint", { total: form.selectedQuestionIds.length })}
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}
