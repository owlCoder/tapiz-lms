import { ChevronRight, FileText } from "../../../../../shared/components/icons";
import { AttemptAnswerPanel } from "./AttemptAnswerPanel";
import { formatAttemptDate, formatScorePercent } from "./utils";
import type { StudentGroup } from "./types";

interface SubmissionsTableProps {
  groups: StudentGroup[];
  expandedStudentId: number | null;
  viewAttemptId: number | null;
  onToggleStudent: (studentId: number) => void;
  onToggleAttempt: (attemptId: number) => void;
  t: (key: string, options?: Record<string, unknown>) => string;
}

export function SubmissionsTable({
  groups,
  expandedStudentId,
  viewAttemptId,
  onToggleStudent,
  onToggleAttempt,
  t,
}: SubmissionsTableProps) {
  if (groups.length === 0) {
    return <p className="py-6 text-center text-sm text-txt-4">{t("quiz.noSubmissions")}</p>;
  }

  return (
    <div className="overflow-hidden border border-border-hi">
      <div className="hidden grid-cols-[20px_1fr_160px_80px_60px_130px_28px] gap-x-3 border-b border-border-hi bg-ink-300 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-txt-4 md:grid">
        <span />
        <span>{t("quiz.colStudent")}</span>
        <span>{t("quiz.colIndex")}</span>
        <span>{t("quiz.colPoints")}</span>
        <span>%</span>
        <span>{t("quiz.colSubmitted")}</span>
        <span />
      </div>

      {groups.map((group, groupIndex) => {
        const hasMultipleAttempts = group.attempts.length > 1;
        const isExpanded = expandedStudentId === group.studentId;

        return (
          <div key={group.studentId}>
            <div
              className={`grid grid-cols-[20px_1fr_160px_80px_60px_130px_28px] items-center gap-x-3 px-3 py-2.5 text-xs ${
                groupIndex > 0 ? "border-t border-border-hi" : ""
              } ${hasMultipleAttempts ? "cursor-pointer" : ""}`}
              onClick={() => hasMultipleAttempts && onToggleStudent(group.studentId)}
            >
              <span className="flex items-center justify-center">
                {hasMultipleAttempts && (
                  <ChevronRight
                    size={12}
                    className={`text-txt-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                  />
                )}
              </span>
              <span className="truncate font-semibold text-txt-1">{group.studentName}</span>
              <span className="inline-flex w-fit whitespace-nowrap border border-primary-300/25 bg-primary-300/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-300">
                {group.indexLabel}
              </span>
              <span className="font-mono text-txt-1">
                {group.best.submittedAt ? `${group.best.score ?? 0} / ${group.best.maxScore ?? 0}` : "-"}
              </span>
              <span className="font-semibold text-good">
                {formatScorePercent(group.best.score, group.best.maxScore)}
              </span>
              <span className={hasMultipleAttempts ? "text-primary-300" : "text-txt-3"}>
                {hasMultipleAttempts ? t("quiz.attemptsCount", { count: group.attempts.length }) : formatAttemptDate(group.best.submittedAt)}
              </span>

              {!hasMultipleAttempts && group.best.submittedAt ? (
                <button
                  onClick={(event) => {
                    event.stopPropagation();
                    onToggleAttempt(group.best.attemptId);
                  }}
                  title={t("quiz.colReview")}
                  className={viewAttemptId === group.best.attemptId ? "text-primary-300" : "text-txt-4"}
                >
                  <FileText size={13} />
                </button>
              ) : (
                <span />
              )}
            </div>

            {!hasMultipleAttempts && viewAttemptId === group.best.attemptId && (
              <AttemptAnswerPanel attemptId={group.best.attemptId} onClose={() => onToggleAttempt(group.best.attemptId)} />
            )}

            {isExpanded && hasMultipleAttempts && (
              <div className="border-t border-border-hi bg-ink-300">
                {group.attempts.map((attempt, attemptIndex) => (
                  <div key={attempt.attemptId}>
                    <div
                      className={`grid grid-cols-[20px_1fr_160px_80px_60px_130px_28px] items-center gap-x-3 px-3 py-2 text-xs ${
                        attemptIndex > 0 ? "border-t border-border-hi" : ""
                      }`}
                    >
                      <span className="block h-full border-l-2 border-primary-300/35" />
                      <span className="pl-2 text-txt-3">{t("quiz.attemptNumber", { n: attemptIndex + 1 })}</span>
                      <span />
                      <span className="font-mono text-txt-2">
                        {attempt.submittedAt ? `${attempt.score ?? 0} / ${attempt.maxScore ?? 0}` : "-"}
                      </span>
                      <span className="font-semibold text-good">
                        {formatScorePercent(attempt.score, attempt.maxScore)}
                      </span>
                      <span className="text-txt-4">{formatAttemptDate(attempt.submittedAt)}</span>
                      {attempt.submittedAt ? (
                        <button
                          onClick={() => onToggleAttempt(attempt.attemptId)}
                          title={t("quiz.colReview")}
                          className={viewAttemptId === attempt.attemptId ? "text-primary-300" : "text-txt-4"}
                        >
                          <FileText size={13} />
                        </button>
                      ) : (
                        <span />
                      )}
                    </div>

                    {viewAttemptId === attempt.attemptId && (
                      <AttemptAnswerPanel
                        attemptId={attempt.attemptId}
                        onClose={() => onToggleAttempt(attempt.attemptId)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

    </div>
  );
}
