import { useTranslation } from "react-i18next";
import { ConfirmDialog, FormError } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { QuizAttemptInProgressProps } from "./types";
import { AttemptTopBar } from "./AttemptTopBar";
import { AttemptQuestionNav } from "./AttemptQuestionNav";
import { AttemptQuestionBody } from "./AttemptQuestionBody";
import { AttemptBottomNav } from "./AttemptBottomNav";
import { AttemptLockdownBanner } from "./AttemptLockdownBanner";

export function AttemptInProgressView({
  attempt,
  lockdown,
  currentQ,
  answers,
  remaining,
  isSubmitPending,
  submitError,
  showSubmitConfirm,
  onSetCurrentQ,
  onToggleOption,
  onOpenSubmitConfirm,
  onCloseSubmitConfirm,
  onSubmit,
}: QuizAttemptInProgressProps) {
  const { t } = useTranslation("knowledge");
  const totalQ = attempt.questions.length;
  const question = attempt.questions[currentQ];
  const selectedOptions = answers.get(question.id) ?? [];
  const answered = attempt.questions.filter((entry) => (answers.get(entry.id) ?? []).length > 0).length;

  return (
    <div className="fixed inset-0 flex flex-col bg-ink-100">
      <AttemptTopBar
        title={attempt.title}
        answered={answered}
        total={totalQ}
        remaining={remaining}
        submitPending={isSubmitPending}
        onSubmit={onOpenSubmitConfirm}
      />

      {attempt.lockdownMode && (
        <AttemptLockdownBanner
          isFullscreen={lockdown.isFullscreen}
          lossCount={lockdown.lossCount}
          showWarning={lockdown.showWarning}
          onDismissWarning={lockdown.dismissWarning}
          onEnterFullscreen={lockdown.enterFullscreen}
        />
      )}

      <AttemptQuestionNav
        questions={attempt.questions}
        currentQ={currentQ}
        answers={answers}
        onSelect={onSetCurrentQ}
      />

      <AttemptQuestionBody
        question={question}
        currentQ={currentQ}
        totalQ={totalQ}
        selectedOptions={selectedOptions}
        onToggleOption={onToggleOption}
      />

      {submitError && (
        <div className="px-4 pb-2">
          <FormError message={submitError} />
        </div>
      )}

      <AttemptBottomNav
        currentQ={currentQ}
        totalQ={totalQ}
        onPrevious={() => onSetCurrentQ(currentQ - 1)}
        onNext={() => onSetCurrentQ(currentQ + 1)}
      />

      {showSubmitConfirm && (
        <ConfirmDialog
          title={t("attempt.submitTitle")}
          description={t("attempt.submitDesc", { answered, total: totalQ })}
          confirmLabel={t("attempt.submit")}
          icon={<Icon.Check size={16} />}
          loading={isSubmitPending}
          onConfirm={onSubmit}
          onCancel={onCloseSubmitConfirm}
        />
      )}
    </div>
  );
}

