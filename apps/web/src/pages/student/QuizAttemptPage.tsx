import { useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AttemptErrorState,
  AttemptInProgressView,
  AttemptLoadingState,
  AttemptResultView,
  useCountdown,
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
  if (manager.error) return <AttemptErrorState error={manager.error} onBack={handleBack} />;
  if (manager.phase === "loading" || manager.startPending) return <AttemptLoadingState />;
  if (manager.phase === "result" && manager.result) {
    return <AttemptResultView title={manager.attempt?.title ?? null} result={manager.result} onClose={handleBack} />;
  }
  if (!attempt) return null;

  return (
    <AttemptInProgressView
      attempt={attempt}
      currentQ={manager.currentQ}
      answers={manager.answers}
      remaining={remaining}
      isSubmitPending={manager.submitPending}
      showSubmitConfirm={manager.showSubmitConfirm}
      onSetCurrentQ={handleSetCurrentQ}
      onToggleOption={manager.toggleOption}
      onOpenSubmitConfirm={() => manager.setShowSubmitConfirm(true)}
      onCloseSubmitConfirm={() => manager.setShowSubmitConfirm(false)}
      onSubmit={manager.submitAttempt}
    />
  );
}
