import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Check, CheckSquare, X } from "@tapizlabs/ui";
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
    <SidePanel
      isOpen
      onClose={onCancel}
      title={titleLabel}
      icon={<CheckSquare size={18} className="text-primary-300" />}
      closeLabel={t("quiz.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Check size={14} />}
            disabled={!manager.canSubmit}
            loading={manager.isPending}
            onClick={manager.submit}
          >
            {mode === "edit" ? t("quiz.saveChanges") : t("quiz.createQuiz")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onCancel} disabled={manager.isPending}>
            {t("quiz.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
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
      </div>
    </SidePanel>
  );
}
