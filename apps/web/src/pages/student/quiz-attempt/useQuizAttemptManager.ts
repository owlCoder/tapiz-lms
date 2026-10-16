import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { AxiosError } from "axios";
import { quizService } from "../../../features/knowledge";
import type { AttemptQuestionDto, AttemptResultDto, QuizAttemptStartDto } from "../../../features/knowledge";
import type { QuizAttemptPhase } from "./types";
import { keepTokenFreshForUnload } from "@tapizlabs/sdk/auth";
import { env } from "../../../lib/env";
import { sendKeepaliveRequest } from "../../../lib/keepaliveTransport";

const DRAFT_INTERVAL_MS = 30_000;
const SUBMIT_MAX_RETRIES = 3;
const SUBMIT_RETRY_DELAY_MS = 2_000;

interface UseQuizAttemptManagerParams {
  quizId: number | null;
  startErrorMessage: string;
  submitErrorMessage: string;
}

interface ErrorDto {
  code?: string;
  message?: string;
  error?: string;
}

function answersToRecord(attempt: QuizAttemptStartDto, answers: Map<number, number[]>): Record<number, number[]> {
  const record: Record<number, number[]> = {};
  for (const q of attempt.questions) {
    const selected = answers.get(q.id);
    if (selected && selected.length > 0) record[q.id] = selected;
  }
  return record;
}

function restoreAnswers(draft: Record<number, number[]>): Map<number, number[]> {
  const map = new Map<number, number[]>();
  for (const [k, v] of Object.entries(draft)) {
    const qId = parseInt(k, 10);
    if (!isNaN(qId) && Array.isArray(v) && v.length > 0) map.set(qId, v);
  }
  return map;
}

function resolveError(t: (key: string, options?: { defaultValue: string }) => string, body: ErrorDto | undefined, fallback: string): string {
  // Structured errors carry a stable code with a localized message in `common:errors`.
  if (body?.code) {
    const byCode = t(`common:errors.${body.code}`, { defaultValue: "" });
    if (byCode) return byCode;
  }
  const apiMessage = body?.message ?? body?.error;
  if (!apiMessage) return fallback;
  const translated = t(apiMessage);
  return translated !== apiMessage ? translated : fallback;
}

export function useQuizAttemptManager({
  quizId,
  startErrorMessage,
  submitErrorMessage,
}: UseQuizAttemptManagerParams) {
  const { t } = useTranslation("knowledge");
  const [phase, setPhase] = useState<QuizAttemptPhase>("loading");
  const [attempt, setAttempt] = useState<QuizAttemptStartDto | null>(null);
  const [answers, setAnswers] = useState<Map<number, number[]>>(new Map());
  const [result, setResult] = useState<AttemptResultDto | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  // Start and submit failures are kept apart on purpose: a failed start has no attempt to show, so
  // it takes over the screen, but a failed submit must leave the attempt (and the student's answers)
  // on screen so they can retry — replacing it would strand them mid-exam.
  const [startError, setStartError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  const submittingRef = useRef(false);
  const submitRetriesRef = useRef(0);
  const answersRef = useRef(answers);
  const attemptRef = useRef(attempt);
  const startedQuizIdRef = useRef<number | null>(null);
  const startInFlightQuizIdRef = useRef<number | null>(null);

  useEffect(() => { answersRef.current = answers; });
  useEffect(() => { attemptRef.current = attempt; });

  const startMutation = useMutation({
    mutationFn: (resolvedQuizId: number) => quizService.start(resolvedQuizId),
    onSuccess: (response, resolvedQuizId) => {
      startedQuizIdRef.current = resolvedQuizId;
      const data = response.data;
      setAttempt(data);
      if (data.draftAnswers && Object.keys(data.draftAnswers).length > 0) {
        setAnswers(restoreAnswers(data.draftAnswers));
      }
      setPhase("attempt");
    },
    onError: (errorResponse: AxiosError<ErrorDto>) => {
      setStartError(resolveError(t, errorResponse.response?.data, startErrorMessage));
    },
  });
  const startQuiz = startMutation.mutate;

  const submitMutation = useMutation({
    mutationFn: (payload: { attemptId: number; answers: { questionId: number; selectedOptions: number[] }[] }) =>
      quizService.submit(payload.attemptId, payload.answers),
    onSuccess: (response) => {
      submitRetriesRef.current = 0;
      setSubmitError(null);
      setResult(response.data);
      setPhase("result");
    },
    onError: (errorResponse: AxiosError<ErrorDto>) => {
      if (submitRetriesRef.current < SUBMIT_MAX_RETRIES && attemptRef.current) {
        submitRetriesRef.current += 1;
        const currentAttempt = attemptRef.current;
        const currentAnswers = answersRef.current;
        setTimeout(() => {
          submitMutation.mutate({
            attemptId: currentAttempt.attemptId,
            answers: currentAttempt.questions.map((q) => ({
              questionId: q.id,
              selectedOptions: currentAnswers.get(q.id) ?? [],
            })),
          });
        }, SUBMIT_RETRY_DELAY_MS);
      } else {
        // Retries exhausted: re-arm Submit (`submittingRef` guards re-entry) and surface the error
        // inside the attempt view rather than replacing it.
        submittingRef.current = false;
        submitRetriesRef.current = 0;
        setSubmitError(resolveError(t, errorResponse.response?.data, submitErrorMessage));
      }
    },
  });

  useEffect(() => {
    if (!quizId) {
      startedQuizIdRef.current = null;
      startInFlightQuizIdRef.current = null;
      return;
    }
    if (startedQuizIdRef.current === quizId) return;
    if (startInFlightQuizIdRef.current === quizId) return;
    startInFlightQuizIdRef.current = quizId;
    startQuiz(quizId);
  }, [quizId, startQuiz]);

  useEffect(() => {
    if (!startMutation.isPending) {
      startInFlightQuizIdRef.current = null;
    }
  }, [startMutation.isPending]);

  // Auto-save draft every 30s while attempt is in progress
  useEffect(() => {
    if (phase !== "attempt") return;

    const id = setInterval(() => {
      const currentAttempt = attemptRef.current;
      if (!currentAttempt || submittingRef.current) return;
      const record = answersToRecord(currentAttempt, answersRef.current);
      void quizService.saveDraft(currentAttempt.attemptId, record);
    }, DRAFT_INTERVAL_MS);

    return () => clearInterval(id);
  }, [phase]);

  // An attempt can sit open with no API traffic for longer than the token's remaining life, so keep
  // it refreshed while the attempt is in progress — otherwise the unload save below would 401 and
  // the answers would be lost silently.
  useEffect(() => {
    if (phase !== "attempt") return;
    return keepTokenFreshForUnload();
  }, [phase]);

  // Save draft on page unload
  useEffect(() => {
    if (phase !== "attempt") return;

    const handleUnload = () => {
      const currentAttempt = attemptRef.current;
      if (!currentAttempt || submittingRef.current) return;
      // Synchronous handler: cannot await a token refresh, so send only a token that is still
      // valid. `null` means the write would 401 anyway — the 30s interval save above is the
      // fallback for that (rare) case.
      const record = answersToRecord(currentAttempt, answersRef.current);
      // keepalive lets the browser finish the request during navigation/unload.
      sendKeepaliveRequest(`${env.restApiUrl}/knowledge/attempts/${currentAttempt.attemptId}/draft`, "PATCH", { answers: record });
    };

    window.addEventListener("beforeunload", handleUnload);
    return () => window.removeEventListener("beforeunload", handleUnload);
  }, [phase]);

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
    submitRetriesRef.current = 0;
    setSubmitError(null);
    setShowSubmitConfirm(false);

    const answersPayload = attempt.questions.map((question) => ({
      questionId: question.id,
      selectedOptions: answers.get(question.id) ?? [],
    }));

    submitMutation.mutate({ attemptId: attempt.attemptId, answers: answersPayload });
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
    startError,
    submitError,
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
