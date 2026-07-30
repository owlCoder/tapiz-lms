import { useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AttemptErrorState,
  AttemptInProgressView,
  AttemptLoadingState,
  AttemptResultView,
  useCountdown,
  useLockdownMode,
  useQuizAttemptManager,
} from "./quiz-attempt";

export default function QuizAttemptPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation("knowledge");

  const parsedQuizId = Number.parseInt(quizId ?? "", 10);
  const resolvedQuizId = Number.isNaN(parsedQuizId) ? null : parsedQuizId;
  const invalidQuizId = resolvedQuizId === null;

  const manager = useQuizAttemptManager({
    quizId: resolvedQuizId,
    startErrorMessage: t("attempt.errorStart"),
    submitErrorMessage: t("attempt.errorSubmit"),
  });

  const remaining = useCountdown(manager.attempt?.expiresAt ?? null, manager.submitAttempt);

  // Lockdown (#41) only runs while an attempt is actually open, so a result screen or an error
  // does not keep listening for departures.
  const lockdown = useLockdownMode(
    manager.phase === "attempt" && (manager.attempt?.lockdownMode ?? false),
    manager.attempt?.attemptId ?? null,
  );

  const handleBack = useCallback(() => {
    navigate(-1);
  }, [navigate]);
  const attempt = manager.attempt;
  const setCurrentQ = manager.setCurrentQ;

  const handleSetCurrentQ = useCallback(
    (index: number) => {
      if (!attempt) return;
      const maxIndex = attempt.questions.length - 1;
      setCurrentQ(Math.max(0, Math.min(index, maxIndex)));
    },
    [attempt, setCurrentQ],
  );

  if (invalidQuizId) return <AttemptErrorState error={t("attempt.errorStart")} onBack={handleBack} />;
  // Only a failed start replaces the screen. A failed submit is shown inside the attempt view so the
  // student keeps their answers and can retry.
  if (manager.startError) return <AttemptErrorState error={manager.startError} onBack={handleBack} />;
  if (manager.phase === "loading" && !manager.attempt) return <AttemptLoadingState />;
  if (manager.phase === "result" && manager.result) {
    return <AttemptResultView title={manager.attempt?.title ?? null} result={manager.result} onClose={handleBack} />;
  }
  if (!attempt) return null;

  return (
    <AttemptInProgressView
      attempt={attempt}
      lockdown={lockdown}
      currentQ={manager.currentQ}
      answers={manager.answers}
      remaining={remaining}
      isSubmitPending={manager.submitPending}
      submitError={manager.submitError}
      showSubmitConfirm={manager.showSubmitConfirm}
      onSetCurrentQ={handleSetCurrentQ}
      onToggleOption={manager.toggleOption}
      onOpenSubmitConfirm={() => manager.setShowSubmitConfirm(true)}
      onCloseSubmitConfirm={() => manager.setShowSubmitConfirm(false)}
      onSubmit={manager.submitAttempt}
    />
  );
}
