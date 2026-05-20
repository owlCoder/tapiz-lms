import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useTranslation } from "react-i18next";
import { quizService } from "../../features/knowledge/services/knowledgeService";
import { Button } from "../../shared/components/ui/forms/Button";
import { Spinner } from "../../shared/components/ui/feedback/Spinner";
import { ConfirmDialog } from "../../shared/components/ui/modals/ConfirmDialog";
import * as Icon from "../../shared/components/icons";
import type { QuizAttemptStartDto, AttemptResultDto } from "../../features/knowledge/models/Quiz";

function useCountdown(expiresAt: string | null, onExpire: () => void) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!expiresAt) return;

    const update = () => {
      const diff = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setRemaining(diff);
      if (diff === 0) onExpire();
    };

    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [expiresAt]); // eslint-disable-line react-hooks/exhaustive-deps

  return remaining;
}

function formatCountdown(secs: number | null) {
  if (secs === null) return null;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function QuizAttemptPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation("knowledge");

  const [phase, setPhase] = useState<"loading" | "attempt" | "result">("loading");
  const [attempt, setAttempt] = useState<QuizAttemptStartDto | null>(null);
  const [answers, setAnswers] = useState<Map<number, number[]>>(new Map());
  const [result, setResult] = useState<AttemptResultDto | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const submittingRef = useRef(false);

  const startMutation = useMutation({
    mutationFn: () => quizService.start(parseInt(quizId!)),
    onSuccess: (res) => {
      setAttempt(res.data);
      setPhase("attempt");
    },
    onError: (e: AxiosError<{ message?: string; error?: string }>) => setError(e.response?.data?.message ?? e.response?.data?.error ?? t("attempt.errorStart")),
  });

  const submitMutation = useMutation({
    mutationFn: (answersArr: { questionId: number; selectedOptions: number[] }[]) =>
      quizService.submit(attempt!.attemptId, answersArr),
    onSuccess: (res) => {
      setResult(res.data);
      setPhase("result");
    },
    onError: (e: AxiosError<{ message?: string; error?: string }>) => setError(e.response?.data?.message ?? e.response?.data?.error ?? t("attempt.errorSubmit")),
  });

  useEffect(() => {
    startMutation.mutate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = useCallback(() => {
    if (submittingRef.current || !attempt) return;
    submittingRef.current = true;
    setShowSubmitConfirm(false);

    const answersArr = attempt.questions.map(q => ({
      questionId: q.id,
      selectedOptions: answers.get(q.id) ?? [],
    }));

    submitMutation.mutate(answersArr);
  }, [attempt, answers]); // eslint-disable-line react-hooks/exhaustive-deps

  const remaining = useCountdown(attempt?.expiresAt ?? null, handleSubmit);

  const toggleOption = (questionId: number, optionId: number, type: string) => {
    setAnswers(prev => {
      const map = new Map(prev);
      const current = map.get(questionId) ?? [];

      if (type === "single" || type === "truefalse") {
        map.set(questionId, current.includes(optionId) ? [] : [optionId]);
      } else {
        map.set(
          questionId,
          current.includes(optionId) ? current.filter(id => id !== optionId) : [...current, optionId],
        );
      }

      return map;
    });
  };

  if (error) {
    const isAttemptsExceeded = error.includes("sve pokušaje");
    return (
      <div className="fixed inset-0 flex items-center justify-center p-4" style={{ background: "var(--color-ink-100)" }}>
        <div
          className="max-w-sm w-full p-6 text-center space-y-4"
          style={{
            background: "var(--color-ink-200)",
            border: "1px solid var(--color-border-hi)",
            borderTop: `2px solid ${isAttemptsExceeded ? "var(--color-primary-300)" : "var(--color-warn)"}`,
          }}
        >
          {isAttemptsExceeded
            ? <Icon.CheckSquare size={28} style={{ color: "var(--color-primary-300)", margin: "0 auto" }} />
            : <Icon.Alert size={28} style={{ color: "var(--color-warn)", margin: "0 auto" }} />
          }
          <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            {isAttemptsExceeded ? t("attempt.attemptsExceeded") : t("attempt.errorTitle")}
          </p>
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{error}</p>
          <Button variant="secondary" icon={<Icon.ChevronLeft size={13} />} onClick={() => navigate(-1)}>{t("attempt.back")}</Button>
        </div>
      </div>
    );
  }

  if (phase === "loading" || startMutation.isPending) {
    return (
      <div className="fixed inset-0 flex items-center justify-center" style={{ background: "var(--color-ink-100)" }}>
        <div className="text-center space-y-3">
          <Spinner />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("attempt.loading")}</p>
        </div>
      </div>
    );
  }

  if (phase === "result" && result) {
    const passed = result.percentage >= 50;
    return (
      <div className="fixed inset-0 overflow-y-auto" style={{ background: "var(--color-ink-100)" }}>
        <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">

          {/* Score hero */}
          <div
            className="p-6 text-center space-y-3"
            style={{
              background: "var(--color-ink-200)",
              border: "1px solid var(--color-border-hi)",
              borderTop: `2px solid ${passed ? "var(--color-good)" : "var(--color-warn)"}`,
            }}
          >
            <div
              className="inline-flex items-center justify-center w-20 h-20 text-3xl font-bold mx-auto"
              style={{
                border: `2px solid ${passed ? "var(--color-good)" : "var(--color-warn)"}`,
                color: passed ? "var(--color-good)" : "var(--color-warn)",
                fontFamily: "var(--font-display)",
              }}
            >
              {result.percentage}%
            </div>
            <div>
              <h2 className="text-xl font-bold" style={{ color: "var(--color-txt-1)", fontFamily: "var(--font-display)" }}>
                {attempt?.title ?? t("attempt.quizResult")}
              </h2>
              <p className="text-sm mt-1" style={{ color: "var(--color-txt-3)" }}>
                {t("attempt.scoreDesc", { score: result.score, max: result.maxScore })}
              </p>
            </div>
          </div>

          {/* Answer review */}
          {result.answers && result.answers.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
                {t("attempt.reviewTitle")}
              </p>
              {result.answers.map((a, i) => (
                <div
                  key={a.questionId}
                  className="px-4 py-3 space-y-2"
                  style={{
                    background: "var(--color-ink-200)",
                    border: `1px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
                    borderLeft: `3px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 flex-1 min-w-0">
                      <span
                        className="shrink-0 mt-0.5 flex items-center justify-center w-4 h-4"
                        style={{
                          background: a.isCorrect ? "var(--color-good)" : "var(--color-warn)",
                          borderRadius: "50%",
                        }}
                      >
                        {a.isCorrect
                          ? <Icon.Check size={9} style={{ color: "black" }} />
                          : <Icon.X size={9} style={{ color: "black" }} />
                        }
                      </span>
                      <p className="text-sm" style={{ color: "var(--color-txt-1)" }}>
                        {i + 1}. {a.questionText}
                      </p>
                    </div>
                    <span
                      className="text-xs font-mono shrink-0 px-2 py-0.5"
                      style={{
                        color: a.isCorrect ? "var(--color-good)" : "var(--color-warn)",
                        border: `1px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
                        background: a.isCorrect ? "rgba(77,214,163,0.08)" : "rgba(255,122,77,0.08)",
                      }}
                    >
                      {a.isCorrect ? `+${a.earnedPoints}` : `0 / ${a.points}`} bod.
                    </span>
                  </div>
                  {a.explanation && (
                    <p className="text-xs pl-6 italic" style={{ color: "var(--color-txt-3)" }}>
                      {a.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-center">
            <Button icon={<Icon.ChevronLeft size={13} />} onClick={() => navigate(-1)}>{t("attempt.close")}</Button>
          </div>
        </div>
      </div>
    );
  }

  if (!attempt) return null;
  const q = attempt.questions[currentQ];
  const totalQ = attempt.questions.length;
  const selectedOptions = answers.get(q?.id) ?? [];
  const answered = attempt.questions.filter(q => (answers.get(q.id) ?? []).length > 0).length;

  return (
    <div className="fixed inset-0 flex flex-col" style={{ background: "var(--color-ink-100)" }}>
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-6 py-3 shrink-0"
        style={{ background: "var(--color-ink-200)", borderBottom: "1px solid var(--color-border-hi)" }}
      >
        <div>
          <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)", fontFamily: "var(--font-display)" }}>
            {attempt.title}
          </p>
          <p className="text-xs" style={{ color: "var(--color-txt-4)" }}>
            {t("attempt.answered", { answered, total: totalQ })}
          </p>
        </div>

        <div className="flex items-center gap-4">
          {remaining !== null && (
            <div
              className="flex items-center gap-1.5 px-3 py-1.5"
              style={{
                background: remaining < 300 ? "rgba(255,122,77,0.1)" : "var(--color-ink-300)",
                border: `1px solid ${remaining < 300 ? "var(--color-warn)" : "var(--color-border-hi)"}`,
                color: remaining < 300 ? "var(--color-warn)" : "var(--color-txt-2)",
              }}
            >
              <Icon.Clock size={13} />
              <span className="text-sm font-mono font-bold">{formatCountdown(remaining)}</span>
            </div>
          )}

          <Button
            variant="primary"
            size="sm"
            icon={<Icon.Check size={13} />}
            loading={submitMutation.isPending}
            onClick={() => setShowSubmitConfirm(true)}
          >
            {t("attempt.submit")}
          </Button>
        </div>
      </div>

      {/* Question nav */}
      <div
        className="flex items-center gap-1.5 px-6 py-2 overflow-x-auto shrink-0"
        style={{ background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border-hi)" }}
      >
        {attempt.questions.map((question, i) => {
          const isAnswered = (answers.get(question.id) ?? []).length > 0;
          const isCurrent = i === currentQ;
          return (
            <button
              key={question.id}
              onClick={() => setCurrentQ(i)}
              className="w-8 h-8 text-xs font-mono font-bold shrink-0"
              style={{
                background: isCurrent ? "var(--color-primary-300)" : isAnswered ? "rgba(94,231,255,0.15)" : "var(--color-ink-400)",
                color: isCurrent ? "black" : isAnswered ? "var(--color-primary-300)" : "var(--color-txt-3)",
                border: `1px solid ${isCurrent ? "var(--color-primary-300)" : isAnswered ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
              }}
            >
              {i + 1}
            </button>
          );
        })}
      </div>

      {/* Question body */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-2xl mx-auto space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: "var(--color-txt-4)" }}>
              {t("attempt.questionOf", { current: currentQ + 1, total: totalQ, points: q.points, label: q.points === 1 ? t("attempt.pointSingular") : t("attempt.pointPlural") })}
            </p>
            <p className="text-base" style={{ color: "var(--color-txt-1)", fontFamily: "var(--font-display)", lineHeight: 1.6 }}>
              {q.text}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--color-txt-4)" }}>
              {q.type === "single" ? t("attempt.hintSingle") :
               q.type === "truefalse" ? t("attempt.hintTrueFalse") :
               t("attempt.hintMultiple")}
            </p>
          </div>

          <div className="space-y-2">
            {q.options.map(opt => {
              const selected = selectedOptions.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleOption(q.id, opt.id, q.type)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left transition-colors"
                  style={{
                    background: selected ? "rgba(94,231,255,0.08)" : "var(--color-ink-300)",
                    border: `1px solid ${selected ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                  }}
                >
                  <span
                    className="w-4 h-4 shrink-0 flex items-center justify-center"
                    style={{
                      background: selected ? "var(--color-primary-300)" : "transparent",
                      border: `1px solid ${selected ? "var(--color-primary-300)" : "var(--color-border-hi)"}`,
                      borderRadius: q.type !== "multiple" ? "50%" : 2,
                    }}
                  >
                    {selected && <Icon.Check size={10} style={{ color: "black" }} />}
                  </span>
                  <span className="text-sm" style={{ color: selected ? "var(--color-txt-1)" : "var(--color-txt-2)" }}>
                    {opt.text}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom nav */}
      <div
        className="flex items-center justify-between px-6 py-3 shrink-0"
        style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border-hi)" }}
      >
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon.ChevronLeft size={13} />}
          disabled={currentQ === 0}
          onClick={() => setCurrentQ(c => c - 1)}
        >
          {t("attempt.previous")}
        </Button>

        <span className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>
          {currentQ + 1} / {totalQ}
        </span>

        <Button
          variant="secondary"
          size="sm"
          iconRight={<Icon.ChevronRight size={13} />}
          disabled={currentQ === totalQ - 1}
          onClick={() => setCurrentQ(c => c + 1)}
        >
          {t("attempt.next")}
        </Button>
      </div>

      {showSubmitConfirm && (
        <ConfirmDialog
          title={t("attempt.submitTitle")}
          description={t("attempt.submitDesc", { answered, total: totalQ })}
          confirmLabel={t("attempt.submit")}
          icon={<Icon.Check size={16} />}
          loading={submitMutation.isPending}
          onConfirm={handleSubmit}
          onCancel={() => setShowSubmitConfirm(false)}
        />
      )}
    </div>
  );
}
