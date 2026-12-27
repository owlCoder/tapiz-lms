import { Button, ChevronRight, EmptyState, Eye, FileText } from "@tapizlabs/ui";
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

/**
 * Lockdown departures (#41), as a badge rather than a column: a column would squeeze the table on
 * every quiz while only lockdown quizzes ever carry a value, and a clean attempt should look
 * exactly like an attempt on a normal quiz.
 *
 * Deliberately neutral wording and a warn (not danger) tone — leaving a tab is not proof of
 * anything, and the UI must not present a number as a verdict.
 */
function renderFocusBadge(count: number, t: SubmissionsTableProps["t"]) {
  if (count <= 0) return null;
  return (
    <span
      title={t("quiz.focusLossHint")}
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-warn/10 px-1.5 py-0.5 text-2xs font-bold text-warn"
    >
      <Eye size={10} />
      {count}
    </span>
  );
}

/**
 * Colour the percentage by what it says.
 *
 * Every score used to render in `text-good`, so a 0% was as green as a 100% — the colour carried no
 * information and actively misread as "fine" on a failing attempt. The thresholds match the passing
 * mark used elsewhere in grading (50%), with a middle band so a bare pass is not styled as a
 * success.
 */
function scoreToneClass(score: number | null, maxScore: number | null): string {
  if (score === null || !maxScore) return "text-txt-4";
  const pct = (score / maxScore) * 100;
  if (pct >= 75) return "text-good";
  if (pct >= 50) return "text-txt-1";
  return "text-warn";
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
    return <EmptyState size="compact" surface={false} icon={<FileText />} title={t("quiz.noSubmissions")} description={t("quiz.noSubmissionsHint")} />;
  }

  const scoreLine = (score: number | null, maxScore: number | null, submittedAt: string | null) => (
    <span className="shrink-0 text-right">
      <span className={`block text-sm font-semibold ${scoreToneClass(score, maxScore)}`}>{formatScorePercent(score, maxScore)}</span>
      <span className="block text-xs text-txt-4">{submittedAt ? `${score ?? 0} / ${maxScore ?? 0}` : "-"}</span>
    </span>
  );

  const reviewButton = (attemptId: number) => (
    <Button
      variant={viewAttemptId === attemptId ? "secondary" : "ghost"}
      size="sm"
      icon={<Eye size={15} />}
      title={t("quiz.colReview")}
      aria-label={t("quiz.colReview")}
      aria-expanded={viewAttemptId === attemptId}
      onClick={() => onToggleAttempt(attemptId)}
    />
  );

  return (
    <ul className="overflow-hidden rounded-xl border border-border">
      {groups.map((group) => {
        const hasMultipleAttempts = group.attempts.length > 1;
        const isExpanded = expandedStudentId === group.studentId;
        // Summed across EVERY attempt, not read off `best`. `groupByStudent` picks `best` by score,
        // so a student who left seven times on a 9/10 attempt and stayed put on a later 10/10 one
        // would have had `best.focusLossCount === 0` and no badge at all: the record would exist in
        // the database and be invisible in the only place anyone looks at it.
        const focusLosses = group.attempts.reduce((sum, a) => sum + (a.focusLossCount ?? 0), 0);
        const identity = (
          <span className="min-w-0 flex-1">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-txt-1">{group.studentName}</span>
              {renderFocusBadge(focusLosses, t)}
            </span>
            <span className="block truncate text-xs text-txt-4">
              {group.indexLabel} · {hasMultipleAttempts ? t("quiz.attemptsCount", { count: group.attempts.length }) : formatAttemptDate(group.best.submittedAt)}
            </span>
          </span>
        );

        return (
          <li key={group.studentId} className="border-t border-border first:border-t-0">
            <div className="flex items-center gap-2 px-3 py-2">
              {hasMultipleAttempts ? (
                <button type="button" aria-expanded={isExpanded} onClick={() => onToggleStudent(group.studentId)} className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left">
                  {identity}
                  <ChevronRight size={15} className={`shrink-0 text-txt-4 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                </button>
              ) : identity}
              {scoreLine(group.best.score, group.best.maxScore, group.best.submittedAt)}
              {!hasMultipleAttempts && group.best.submittedAt ? reviewButton(group.best.attemptId) : <span className="w-9 shrink-0" />}
            </div>

            {!hasMultipleAttempts && viewAttemptId === group.best.attemptId && (
              <div className="px-3 pb-3">
                <AttemptAnswerPanel attemptId={group.best.attemptId} />
              </div>
            )}

            {hasMultipleAttempts && isExpanded && (
              <ul className="bg-(--tapiz-bg-surface-muted)">
                {group.attempts.map((attempt, attemptIndex) => (
                  <li key={attempt.attemptId} className="border-t border-border">
                    <div className="flex items-center gap-2 py-2 pr-3 pl-6">
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm text-txt-2">
                          {t("quiz.attemptNumber", { n: attemptIndex + 1 })}
                          {renderFocusBadge(attempt.focusLossCount ?? 0, t)}
                        </span>
                        <span className="block text-xs text-txt-4">{formatAttemptDate(attempt.submittedAt)}</span>
                      </span>
                      {scoreLine(attempt.score, attempt.maxScore, attempt.submittedAt)}
                      {attempt.submittedAt ? reviewButton(attempt.attemptId) : <span className="w-9 shrink-0" />}
                    </div>
                    {viewAttemptId === attempt.attemptId && (
                      <div className="px-3 pb-3">
                        <AttemptAnswerPanel attemptId={attempt.attemptId} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
