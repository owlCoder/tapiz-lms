import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Check, CheckSquare, X } from "../../../../shared/components/icons";
import {
  QuizGeneralSection,
  QuizQuestionSelectionSection,
  QuizScoreColumnSection,
  useQuizInlineFormManager,
  type FormMode,
  type QuizFormState,
  type QuizInlineFormProps,
} from "./quiz-inline-form";

export type { FormMode, QuizFormState };

export function QuizInlineForm({
  mode,
  subjectId,
  banks,
  form,
  setForm,
  editingQuiz,
  onCreated,
  onCancel,
}: QuizInlineFormProps) {
  const { t } = useTranslation("knowledge");
  const manager = useQuizInlineFormManager({
    mode,
    subjectId,
    banks,
    form,
    setForm,
    editingQuiz,
    onCreated,
  });

  const titleLabel =
    mode === "edit" ? t("quiz.editTitle") : mode === "duplicate" ? t("quiz.duplicateTitle") : t("quiz.newTitle");

  return (
    <div className="animate-fade-in-up space-y-4 border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary-300/20 bg-primary-300/10">
          <CheckSquare size={14} className="text-primary-300" />
        </div>
        <p className="text-sm font-semibold text-txt-1">{titleLabel}</p>
      </div>

      <QuizGeneralSection t={t} form={form} setForm={setForm} mode={mode} />

      <QuizQuestionSelectionSection
        t={t}
        mode={mode}
        banks={banks}
        form={form}
        setForm={setForm}
        selectedBankId={manager.selectedBankId}
        onSelectBank={manager.setSelectedBankId}
        bankTags={manager.bankTags}
        allQuestionsInBank={manager.allQuestionsInBank}
        showTagDistribution={manager.showTagDistribution}
        setShowTagDistribution={manager.setShowTagDistribution}
        tagDistribution={manager.tagDistribution}
        setTagDistribution={manager.setTagDistribution}
        onToggleQuestion={manager.toggleQuestion}
        onSelectRandom={manager.selectRandom}
        onSelectAllQuestions={manager.selectAllQuestions}
        onClearSelectedQuestions={manager.clearSelectedQuestions}
        onDrawByTagDistribution={manager.drawByTagDistribution}
      />

      <QuizScoreColumnSection
        t={t}
        form={form}
        setForm={setForm}
        sheets={manager.sheets}
        scoreColumns={manager.scoreColumns}
        showNewColumnForm={manager.showNewColumnForm}
        setShowNewColumnForm={manager.setShowNewColumnForm}
      />

      <div className="flex items-center gap-2 border-t border-border pt-1">
        <Button
          size="sm"
          icon={<Check size={13} />}
          disabled={!manager.canSubmit}
          loading={manager.isPending}
          onClick={manager.submit}
        >
          {mode === "edit" ? t("quiz.saveChanges") : t("quiz.createQuiz")}
        </Button>
        <Button variant="ghost" size="sm" icon={<X size={13} />} onClick={onCancel} disabled={manager.isPending}>
          {t("quiz.cancel")}
        </Button>
      </div>
    </div>
  );
}
