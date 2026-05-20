import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { qk } from "../../../../shared/queryKeys";
import { quizService } from "../../services/knowledgeService";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";

interface Props {
  subjectId: number;
}

function pct(score: number, max: number) {
  if (!max) return "—";
  return `${Math.round((score / max) * 100)}%`;
}

function formatDate(d: string | Date | null) {
  if (!d) return "—";
  return new Date(d as string).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function AttemptDetail({ attemptId, quizId }: { attemptId: number; quizId: number }) {
  const { t } = useTranslation("knowledge");
  const { data, isLoading } = useQuery({
    queryKey: qk.quizMyAttempts(quizId),
    queryFn: () => quizService.getMyAttempts(quizId).then(r => r.data),
    staleTime: 60_000,
  });

  const attempt = data?.find(a => a.attemptId === attemptId);

  if (isLoading) return (
    <div className="px-4 py-3 space-y-2 animate-pulse" style={{ background: "var(--color-ink-400)", borderTop: "1px solid var(--color-border-hi)" }}>
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-3 w-full" />
    </div>
  );

  if (!attempt?.answers || attempt.answers.length === 0) {
    return (
      <div className="px-4 py-3 text-xs text-center" style={{ background: "var(--color-ink-400)", borderTop: "1px solid var(--color-border-hi)", color: "var(--color-txt-4)" }}>
        {t("quiz.noAnswers")}
      </div>
    );
  }

  return (
    <div className="space-y-2 px-4 py-3" style={{ background: "var(--color-ink-400)", borderTop: "1px solid var(--color-border-hi)" }}>
      {attempt.answers.map((a, i) => (
        <div
          key={a.questionId}
          className="px-3 py-2.5 space-y-1"
          style={{
            background: "var(--color-ink-300)",
            borderLeft: `3px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
            border: `1px solid ${a.isCorrect ? "rgba(77,214,163,0.25)" : "rgba(255,122,77,0.25)"}`
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <span
                className="shrink-0 mt-0.5 flex items-center justify-center w-4 h-4 rounded-full"
                style={{ background: a.isCorrect ? "var(--color-good)" : "var(--color-warn)" }}
              >
                {a.isCorrect
                  ? <Icon.Check size={9} style={{ color: "black" }} />
                  : <Icon.X size={9} style={{ color: "black" }} />
                }
              </span>
              <p className="text-xs" style={{ color: "var(--color-txt-1)" }}>
                {i + 1}. {a.questionText}
              </p>
            </div>
            <span
              className="text-[10px] font-mono shrink-0 px-1.5 py-0.5"
              style={{
                color: a.isCorrect ? "var(--color-good)" : "var(--color-warn)",
                border: `1px solid ${a.isCorrect ? "var(--color-good)" : "var(--color-warn)"}`,
                background: a.isCorrect ? "rgba(77,214,163,0.08)" : "rgba(255,122,77,0.08)",
              }}
            >
              {a.isCorrect ? t("quiz.pointsEarned", { points: a.earnedPoints }) : t("quiz.pointsMissed", { points: a.points })}
            </span>
          </div>
          {a.explanation && (
            <p className="text-[11px] pl-6 italic" style={{ color: "var(--color-txt-3)" }}>{a.explanation}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function QuizAttemptHistory({ quizId }: { quizId: number }) {
  const { t } = useTranslation("knowledge");
  const [expandedAttemptId, setExpandedAttemptId] = useState<number | null>(null);

  const { data: attempts = [], isLoading } = useQuery({
    queryKey: qk.quizMyAttempts(quizId),
    queryFn: () => quizService.getMyAttempts(quizId).then(r => r.data),
  });

  if (isLoading) return (
    <div className="space-y-1 animate-pulse px-4 py-3">
      <Skeleton className="h-3 w-48" />
      <Skeleton className="h-3 w-32" />
    </div>
  );

  if (attempts.length === 0) {
    return (
      <p className="text-xs px-4 py-3" style={{ color: "var(--color-txt-4)" }}>
        {t("quiz.noAttempts")}
      </p>
    );
  }

  const best = attempts.reduce((b, a) => a.percentage > b.percentage ? a : b, attempts[0]);

  return (
    <div>
      {/* best score banner */}
      <div className="flex items-center gap-3 px-4 py-2.5" style={{ background: "var(--color-ink-400)", borderTop: "1px solid var(--color-border-hi)" }}>
        <Icon.Trophy size={13} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
        <span className="text-xs font-semibold" style={{ color: "var(--color-txt-3)" }}>
          {t("quiz.bestScore")}
        </span>
        <span className="text-xs font-bold font-mono" style={{ color: best.percentage >= 50 ? "var(--color-good)" : "var(--color-warn)" }}>
          {best.score}/{best.maxScore} ({pct(best.score, best.maxScore)})
        </span>
        <span className="text-[10px] ml-auto" style={{ color: "var(--color-txt-4)" }}>
          {t("quiz.attempts_other", { count: attempts.length })}
        </span>
      </div>

      {/* attempt rows */}
      {attempts.map((a, i) => {
        const isExpanded = expandedAttemptId === a.attemptId;
        const hasAnswers = !!a.answers;
        return (
          <div key={a.attemptId}>
            <div
              className="flex items-center gap-3 px-4 py-2 text-xs"
              style={{
                borderTop: "1px solid var(--color-border-hi)",
                cursor: hasAnswers ? "pointer" : "default",
              }}
              onClick={() => hasAnswers && setExpandedAttemptId(isExpanded ? null : a.attemptId)}
            >
              <span className="font-mono shrink-0" style={{ color: "var(--color-txt-4)" }}>#{i + 1}</span>
              <span className="font-mono font-bold" style={{ color: a.percentage >= 50 ? "var(--color-good)" : "var(--color-warn)" }}>
                {a.score}/{a.maxScore} ({pct(a.score, a.maxScore)})
              </span>
              <span className="flex-1" style={{ color: "var(--color-txt-4)" }}>{formatDate(a.submittedAt)}</span>
              {hasAnswers && (
                <Icon.ChevronRight
                  size={12}
                  style={{
                    color: "var(--color-txt-4)",
                    transform: isExpanded ? "rotate(90deg)" : "none",
                    transition: "transform 0.15s",
                    flexShrink: 0,
                  }}
                />
              )}
            </div>
            {isExpanded && hasAnswers && (
              <AttemptDetail attemptId={a.attemptId} quizId={quizId} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export function StudentQuizView({ subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const [openQuizId, setOpenQuizId] = useState<number | null>(null);
  const navigate = useNavigate();

  const { data: quizzes = [], isLoading } = useQuery({
    queryKey: qk.quizzes(subjectId),
    queryFn: () => quizService.list(subjectId).then(r => r.data),
  });

  const visibleQuizzes = quizzes.filter(q => q.status !== "draft");

  if (isLoading) return (
    <div className="space-y-3 animate-pulse">
      {[0, 1].map(i => (
        <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1.5 flex-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-56" />
            </div>
            <Skeleton className="h-6 w-16 shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );

  if (visibleQuizzes.length === 0) {
    return (
      <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
        <Icon.CheckSquare size={24} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
        <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{t("quiz.empty")}</p>
      </div>
    );
  }

  const STATUS_COLOR: Record<string, string> = {
    open:   "var(--color-good)",
    closed: "var(--color-warn)",
  };

  return (
    <div className="space-y-2">
      {visibleQuizzes.map(q => {
        const isOpen = openQuizId === q.id;
        return (
          <div key={q.id} style={{ border: "1px solid var(--color-border-hi)" }}>
            <div
              className="flex items-start justify-between gap-3 px-4 py-3 cursor-pointer"
              style={{ background: "var(--color-ink-300)" }}
              onClick={() => setOpenQuizId(isOpen ? null : q.id)}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-semibold truncate" style={{ color: "var(--color-txt-1)" }}>{q.title}</p>
                  <span
                    className="text-[10px] font-mono px-1.5 py-0.5 shrink-0"
                    style={{
                      color: STATUS_COLOR[q.status] ?? "var(--color-txt-4)",
                      border: `1px solid ${STATUS_COLOR[q.status] ?? "var(--color-border-hi)"}`,
                      background: `${STATUS_COLOR[q.status] ?? "transparent"}14`,
                    }}
                  >
                    {t(`quiz.status${q.status.charAt(0).toUpperCase() + q.status.slice(1)}`)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-3 text-xs" style={{ color: "var(--color-txt-4)" }}>
                  <span>{t("quiz.questions", { count: q.questionCount })}</span>
                  {q.durationMinutes && <span>{t("quiz.duration", { minutes: q.durationMinutes })}</span>}
                  <span>{t("quiz.maxAttempts", { count: q.maxAttempts })}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {q.status === "open" && (
                  <Button
                    size="xs"
                    variant="primary"
                    icon={<Icon.ChevronRight size={11} />}
                    onClick={e => { e.stopPropagation(); navigate(`/dashboard/quiz/${q.id}`); }}
                  >
                    {t("quiz.start")}
                  </Button>
                )}
                <Icon.ChevronDown
                  size={14}
                  style={{
                    color: "var(--color-txt-4)",
                    transform: isOpen ? "rotate(180deg)" : "none",
                    transition: "transform 0.15s",
                  }}
                />
              </div>
            </div>
            {isOpen && <QuizAttemptHistory quizId={q.id} />}
          </div>
        );
      })}
    </div>
  );
}
