import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { quizService } from "../../../features/knowledge/services/knowledgeService";
import type { AttemptQuestionDto, AttemptResultDto, QuizAttemptStartDto } from "../../../features/knowledge/models/Quiz";
import type { QuizAttemptPhase } from "./types";

interface UseQuizAttemptManagerParams {
  quizId: number | null;
  startErrorMessage: string;
  submitErrorMessage: string;
}

interface ErrorDto {
  message?: string;
  error?: string;
}

export function useQuizAttemptManager({
  quizId,
  startErrorMessage,
  submitErrorMessage,
}: UseQuizAttemptManagerParams) {
  const [phase, setPhase] = useState<QuizAttemptPhase>("loading");
  const [attempt, setAttempt] = useState<QuizAttemptStartDto | null>(null);
  const [answers, setAnswers] = useState<Map<number, number[]>>(new Map());
  const [result, setResult] = useState<AttemptResultDto | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const submittingRef = useRef(false);

  const startMutation = useMutation({
    mutationFn: (resolvedQuizId: number) => quizService.start(resolvedQuizId),
    onSuccess: (response) => {
      setAttempt(response.data);
      setPhase("attempt");
    },
    onError: (errorResponse: AxiosError<ErrorDto>) => {
      setError(errorResponse.response?.data?.message ?? errorResponse.response?.data?.error ?? startErrorMessage);
    },
  });
  const startQuiz = startMutation.mutate;

  const submitMutation = useMutation({
    mutationFn: (payload: { attemptId: number; answers: { questionId: number; selectedOptions: number[] }[] }) =>
      quizService.submit(payload.attemptId, payload.answers),
    onSuccess: (response) => {
      setResult(response.data);
      setPhase("result");
    },
    onError: (errorResponse: AxiosError<ErrorDto>) => {
      submittingRef.current = false;
      setError(errorResponse.response?.data?.message ?? errorResponse.response?.data?.error ?? submitErrorMessage);
    },
  });

  useEffect(() => {
    if (!quizId) return;

    startQuiz(quizId);
  }, [quizId, startQuiz]);

  const toggleOption = useCallback(
    (questionId: number, optionId: number, questionType: AttemptQuestionDto["type"]) => {
      setAnswers((prev) => {
        const next = new Map(prev);
        const current = next.get(questionId) ?? [];

        if (questionType === "single" || questionType === "truefalse") {
          next.set(questionId, current.includes(optionId) ? [] : [optionId]);
        } else {
          next.set(
            questionId,
            current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId],
          );
        }

        return next;
      });
    },
    [],
  );

  const submitAttempt = useCallback(() => {
    if (submittingRef.current || !attempt) return;

    submittingRef.current = true;
    setShowSubmitConfirm(false);
    const answersPayload = attempt.questions.map((question) => ({
      questionId: question.id,
      selectedOptions: answers.get(question.id) ?? [],
    }));

    submitMutation.mutate({
      attemptId: attempt.attemptId,
      answers: answersPayload,
    });
  }, [attempt, answers, submitMutation]);

  const answeredCount = attempt
    ? attempt.questions.filter((question) => (answers.get(question.id) ?? []).length > 0).length
    : 0;

  return {
    phase,
    attempt,
    answers,
    result,
    currentQ,
    error,
    showSubmitConfirm,
    startPending: startMutation.isPending,
    submitPending: submitMutation.isPending,
    answeredCount,
    setCurrentQ,
    setShowSubmitConfirm,
    toggleOption,
    submitAttempt,
  };
}
