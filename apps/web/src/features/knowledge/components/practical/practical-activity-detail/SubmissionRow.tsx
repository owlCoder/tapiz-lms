import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import * as Icon from "../../../../../shared/components/icons";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { practicalService } from "../../../services/knowledgeService";
import type { SubmissionDto } from "../../../models/PracticalActivity";

interface SubmissionRowProps {
  submission: SubmissionDto;
  isGrading: boolean;
  onStartGrade: () => void;
  onCancelGrade: () => void;
  onGraded: () => void;
  onDownloadFile: (fileId: number) => void;
}

const inputClassName =
  "w-full border border-[var(--color-border-hi)] bg-[var(--color-ink-400)] px-3 py-2 text-sm text-[var(--color-txt-1)] outline-none";

export function SubmissionRow({
  submission,
  isGrading,
  onStartGrade,
  onCancelGrade,
  onGraded,
  onDownloadFile,
}: SubmissionRowProps) {
  const { t } = useTranslation("knowledge");
  const [score, setScore] = useState(submission.score?.toString() ?? "");
  const [comment, setComment] = useState(submission.comment ?? "");

  const gradeMutation = useMutation({
    mutationFn: () =>
      practicalService.gradeSubmission(submission.id, {
        score: score ? parseFloat(score) : undefined,
        comment: comment || undefined,
      }),
    onSuccess: onGraded,
  });

  const handleStartGrade = () => {
    setScore(submission.score?.toString() ?? "");
    setComment(submission.comment ?? "");
    onStartGrade();
  };

  return (
    <div className="border border-[var(--color-border-hi)] bg-[var(--color-ink-300)]">
      <div className="space-y-2 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-[var(--color-txt-1)]">{submission.studentName}</p>
            <p className="text-xs font-mono text-[var(--color-txt-4)]">
              {submission.smer} {submission.indexNumber}/{submission.enrollmentYear}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {submission.score !== null && (
              <span className="text-sm font-semibold text-[var(--color-good)]">
                {submission.score} {t("practical.scoreLabel")}
              </span>
            )}
            {!isGrading && (
              <Button size="xs" variant="outline-primary" onClick={handleStartGrade}>
                {t("practical.gradeButton")}
              </Button>
            )}
          </div>
        </div>

        {submission.comment && !isGrading && (
          <p className="text-xs italic text-[var(--color-txt-3)]">
            {t("practical.commentPrefix")}
            {submission.comment}
          </p>
        )}

        {submission.files.length > 0 && (
          <div className="space-y-1 pl-2">
            {submission.files.map((file) => (
              <div key={file.id} className="flex items-center justify-between">
                <span className="text-xs text-[var(--color-txt-2)]">{file.fileName}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<Icon.Download size={11} />}
                  onClick={() => onDownloadFile(file.id)}
                  title={t("practical.downloadTitle")}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {isGrading && (
        <div className="space-y-3 border-t border-t-[var(--color-border-hi)] bg-[var(--color-ink-200)] px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-txt-3)]">
            {t("practical.gradeSection")}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--color-txt-3)]">
                {t("practical.pointsLabel")}
              </label>
              <input
                type="number"
                value={score}
                onChange={(event) => setScore(event.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--color-txt-3)]">
                {t("practical.commentLabel")}
              </label>
              <input
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                className={inputClassName}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              icon={<Icon.Check size={13} />}
              loading={gradeMutation.isPending}
              onClick={() => gradeMutation.mutate()}
            >
              {t("practical.saveGrade")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              icon={<Icon.X size={13} />}
              onClick={onCancelGrade}
              disabled={gradeMutation.isPending}
            >
              {t("practical.cancel")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
