import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Check, CheckSquare, X } from "@tapizlabs/ui";
import {
  QuizAvailabilitySection,
  QuizGeneralSection,
  QuizQuestionSelectionSection,
  QuizScoreColumnSection,
  useQuizAvailabilityManager,
  useQuizInlineFormManager,
  type FormMode,
  type QuizFormState,
  type QuizInlineFormProps,
} from "./quiz-inline-form";

export type { FormMode, QuizFormState };

const PANEL_CLOSE_DELAY_MS = 220;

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
  const [isOpen, setIsOpen] = useState(true);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const runAfterClose = (callback: () => void) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
    }
    setIsOpen(false);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      callback();
    }, PANEL_CLOSE_DELAY_MS);
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => runAfterClose(onCancel)}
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
          <Button
            variant="secondary"
            fullWidth
            icon={<X size={14} />}
            onClick={() => runAfterClose(onCancel)}
            disabled={manager.isPending}
          >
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
            form={form}
            setForm={setForm}
            sheets={manager.sheets}
            scoreColumns={manager.scoreColumns}
            showNewColumnForm={manager.showNewColumnForm}
            setShowNewColumnForm={manager.setShowNewColumnForm}
          />
        )}
      </div>
    </SidePanel>
  );
}
