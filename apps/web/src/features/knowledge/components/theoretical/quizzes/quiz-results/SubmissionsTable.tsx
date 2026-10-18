import { ChevronRight, Eye, FileText } from "@tapizlabs/ui";
import { AttemptAnswerPanel } from "./AttemptAnswerPanel";
import { formatAttemptDate, formatScorePercent } from "./utils";
import type { StudentGroup } from "./types";

const ROW_GRID = "grid-cols-[20px_1fr_160px_80px_60px_130px_28px]";

interface SubmissionsTableProps {
  groups: StudentGroup[];
  expandedStudentId: number | null;
  viewAttemptId: number | null;
  compact?: boolean;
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
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-warn/25 bg-warn/10 px-1.5 py-0.5 text-2xs font-bold text-warn"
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
  compact = false,
  onToggleStudent,
  onToggleAttempt,
  t,
}: SubmissionsTableProps) {
  const desktopRowClass = compact ? "hidden" : "hidden md:grid";
  const mobileRowClass = compact ? "flex" : "flex md:hidden";

  if (groups.length === 0) {
    return <p className="py-6 text-center text-sm text-txt-4">{t("quiz.noSubmissions")}</p>;
  }

  return (
    <div className="overflow-hidden border border-border-hi">
      <div className={`${desktopRowClass} ${ROW_GRID} gap-x-3 border-b border-border-hi bg-ink-300 px-3 py-2 text-2xs font-semibold text-txt-4`}>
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
        const points = group.best.submittedAt ? `${group.best.score ?? 0} / ${group.best.maxScore ?? 0}` : "-";
        const percent = formatScorePercent(group.best.score, group.best.maxScore);
        const metaRight = hasMultipleAttempts
          ? t("quiz.attemptsCount", { count: group.attempts.length })
          : formatAttemptDate(group.best.submittedAt);

        // Lockdown (#41). Rendered as a badge next to the name rather than as an eighth column: a
        // dedicated column would squeeze the table on EVERY quiz, while only lockdown quizzes ever
        // have a value here. Shown only when there is something to show, so a clean attempt on a
        // locked-down quiz looks exactly like an attempt on a normal one.
        //
        // Deliberately neutral wording and a warn (not danger) tone: the number is not evidence of
        // cheating, and the UI must not present it as a verdict.
        // Summed across EVERY attempt, not read off `best`. `groupByStudent` picks `best` by score,
        // so a student who left seven times on a 9/10 attempt and stayed put on a later 10/10 one
        // would have had `best.focusLossCount === 0` and no badge at all — the record would exist
        // in the database and be invisible in the only place anyone looks at it.
        const focusLosses = group.attempts.reduce((sum, a) => sum + (a.focusLossCount ?? 0), 0);
        const focusBadge = renderFocusBadge(focusLosses, t);

        const reviewButton =
          !hasMultipleAttempts && group.best.submittedAt ? (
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
          ) : null;

        return (
          <div key={group.studentId}>
            {/* Desktop: single grid row */}
            <div
              className={`${desktopRowClass} ${ROW_GRID} items-center gap-x-3 px-3 py-2.5 text-xs ${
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
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-semibold text-txt-1">{group.studentName}</span>
                {focusBadge}
              </span>
              <span className="inline-flex w-fit whitespace-nowrap rounded-full border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-1.5 py-0.5 text-2xs font-bold text-txt-1">
                {group.indexLabel}
              </span>
              <span className="text-txt-1">{points}</span>
              <span className={`font-semibold ${scoreToneClass(group.best.score, group.best.maxScore)}`}>{percent}</span>
              <span className={hasMultipleAttempts ? "text-primary-300" : "text-txt-3"}>{metaRight}</span>
              {reviewButton ?? <span />}
            </div>

            {/* Mobile: stacked card */}
            <div
              className={`${mobileRowClass} flex-col gap-1.5 px-3 py-3 text-xs ${
                groupIndex > 0 ? "border-t border-border-hi" : ""
              } ${hasMultipleAttempts ? "cursor-pointer" : ""}`}
              onClick={() => hasMultipleAttempts && onToggleStudent(group.studentId)}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  {hasMultipleAttempts && (
                    <ChevronRight
                      size={12}
                      className={`shrink-0 text-txt-4 transition-transform ${isExpanded ? "rotate-90" : ""}`}
                    />
                  )}
                  <span className="truncate font-semibold text-txt-1">{group.studentName}</span>
                  {focusBadge}
                </span>
                {reviewButton}
              </div>
              <span className="inline-flex w-fit whitespace-nowrap rounded-full border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) px-1.5 py-0.5 text-2xs font-bold text-txt-1">
                {group.indexLabel}
              </span>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs">
                <span className="text-txt-1">{points}</span>
                <span className={`font-semibold ${scoreToneClass(group.best.score, group.best.maxScore)}`}>{percent}</span>
                <span className={hasMultipleAttempts ? "text-primary-300" : "text-txt-3"}>{metaRight}</span>
              </div>
            </div>

            {!hasMultipleAttempts && viewAttemptId === group.best.attemptId && (
              <AttemptAnswerPanel attemptId={group.best.attemptId} onClose={() => onToggleAttempt(group.best.attemptId)} />
            )}

            {hasMultipleAttempts && (
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                  isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden border-t border-border-hi bg-ink-300">
                {group.attempts.map((attempt, attemptIndex) => {
                  const attemptPoints = attempt.submittedAt ? `${attempt.score ?? 0} / ${attempt.maxScore ?? 0}` : "-";
                  const attemptPercent = formatScorePercent(attempt.score, attempt.maxScore);
                  const attemptReview = attempt.submittedAt ? (
                    <button
                      onClick={() => onToggleAttempt(attempt.attemptId)}
                      title={t("quiz.colReview")}
                      className={viewAttemptId === attempt.attemptId ? "text-primary-300" : "text-txt-4"}
                    >
                      <FileText size={13} />
                    </button>
                  ) : null;

                  return (
                    <div key={attempt.attemptId}>
                      {/* Desktop attempt row */}
                      <div
                        className={`${desktopRowClass} ${ROW_GRID} items-center gap-x-3 px-3 py-2 text-xs ${
                          attemptIndex > 0 ? "border-t border-border-hi" : ""
                        }`}
                      >
                        <span className="block h-full border-l-2 border-(--tapiz-selected-border)" />
                        <span className="flex min-w-0 items-center gap-1.5 pl-2 text-txt-3">
                          {t("quiz.attemptNumber", { n: attemptIndex + 1 })}
                          {renderFocusBadge(attempt.focusLossCount ?? 0, t)}
                        </span>
                        <span />
                        <span className="text-txt-2">{attemptPoints}</span>
                        <span className={`font-semibold ${scoreToneClass(attempt.score, attempt.maxScore)}`}>{attemptPercent}</span>
                        <span className="text-txt-4">{formatAttemptDate(attempt.submittedAt)}</span>
                        {attemptReview ?? <span />}
                      </div>

                      {/* Mobile attempt row */}
                      <div
                        className={`${mobileRowClass} flex-col gap-1.5 border-l-2 border-(--tapiz-selected-border) px-3 py-2.5 text-xs ${
                          attemptIndex > 0 ? "border-t border-border-hi" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5 text-txt-3">
                            {t("quiz.attemptNumber", { n: attemptIndex + 1 })}
                            {renderFocusBadge(attempt.focusLossCount ?? 0, t)}
                          </span>
                          {attemptReview}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs">
                          <span className="text-txt-2">{attemptPoints}</span>
                          <span className={`font-semibold ${scoreToneClass(attempt.score, attempt.maxScore)}`}>{attemptPercent}</span>
                          <span className="text-txt-4">{formatAttemptDate(attempt.submittedAt)}</span>
                        </div>
                      </div>

                      {viewAttemptId === attempt.attemptId && (
                        <AttemptAnswerPanel
                          attemptId={attempt.attemptId}
                          onClose={() => onToggleAttempt(attempt.attemptId)}
                        />
                      )}
                    </div>
                  );
                })}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
