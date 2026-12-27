import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, CheckSquare, X } from "@tapizlabs/ui";
import {
  QuizAvailabilitySection,
  QuizGeneralSection,
  QuizQuestionSelectionSection,
  QuizScoreColumnSection,
  useQuizAvailabilityManager,
  useQuizInlineFormManager,
  type QuizInlineFormProps,
} from "./quiz-inline-form";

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
  // Per-team availability windows (#52). Only meaningful once the quiz exists, so the editor is
  // scoped to edit mode — there is no quiz id to attach an override to while creating or
  // duplicating one. The manager no-ops (and issues no requests) when the id is null.
  const availability = useQuizAvailabilityManager(
    mode === "edit" ? editingQuiz?.id ?? null : null,
    subjectId,
  );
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
    <BaseModal
      isOpen
      onClose={onCancel}
      size="xl"
      title={titleLabel}
      icon={<CheckSquare size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={manager.isPending}>
            {t("quiz.cancel")}
          </Button>
          <Button icon={<Check size={15} />} disabled={!manager.canSubmit} loading={manager.isPending} onClick={manager.submit}>
            {mode === "edit" ? t("quiz.saveChanges") : t("quiz.createQuiz")}
          </Button>
        </>
      )}
    >
      <div className="space-y-5 text-left">
        <QuizGeneralSection t={t} form={form} setForm={setForm} mode={mode} />

        <QuizQuestionSelectionSection
          t={t}
          mode={mode}
          selection={{
            banks, form, setForm, selectedBankId: manager.selectedBankId, bankTags: manager.bankTags,
            allQuestionsInBank: manager.allQuestionsInBank, showTagDistribution: manager.showTagDistribution,
            setShowTagDistribution: manager.setShowTagDistribution, tagDistribution: manager.tagDistribution,
            setTagDistribution: manager.setTagDistribution,
          }}
          actions={{
            onSelectBank: manager.setSelectedBankId, onToggleQuestion: manager.toggleQuestion,
            onSelectRandom: manager.selectRandom, onSelectAllQuestions: manager.selectAllQuestions,
            onClearSelectedQuestions: manager.clearSelectedQuestions, onDrawByTagDistribution: manager.drawByTagDistribution,
          }}
        />

        {mode === "edit" && editingQuiz && (
          <QuizAvailabilitySection
            t={t}
            rows={availability.rows}
            isLoading={availability.isLoading}
            savingTeamId={availability.savingTeamId}
            errorMessage={availability.errorMessage}
            onChange={availability.setRowValue}
            onSave={availability.saveRow}
            onClear={availability.clearRow}
            isDirty={availability.isDirty}
          />
        )}

        {/* Practice quizzes never write a grade, so offering a score column would be misleading —
            the API clears the link regardless of what is picked here. */}
        {!form.isPractice && (
          <QuizScoreColumnSection
            t={t}
            subjectId={subjectId}
            form={form}
            setForm={setForm}
            sheets={manager.sheets}
            scoreColumns={manager.scoreColumns}
            showNewColumnForm={manager.showNewColumnForm}
            setShowNewColumnForm={manager.setShowNewColumnForm}
          />
        )}
      </div>
    </BaseModal>
  );
}
