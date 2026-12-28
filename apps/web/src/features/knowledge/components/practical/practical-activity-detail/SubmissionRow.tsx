import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button, Check, Download, Edit, FieldLabel, StatusBadge, X } from "@stative/ui";
import { practicalService } from "@stative/sdk/knowledge";
import type { SubmissionDto } from "../../../models/PracticalActivity";
import { useFileStorageOff } from "../../../../../shared/hooks/useFileStorageOff";

interface SubmissionRowProps {
  submission: SubmissionDto;
  isGrading: boolean;
  /** True when Tapiz AntiCheat found another submission in this activity with byte-identical file content. */
  isFlagged?: boolean;
  onStartGrade: () => void;
  onCancelGrade: () => void;
  onGraded: () => void;
  onDownloadFile: (fileId: number) => void;
}

export function SubmissionRow({
  submission,
  isGrading,
  isFlagged,
  onStartGrade,
  onCancelGrade,
  onGraded,
  onDownloadFile,
}: SubmissionRowProps) {
  const { t } = useTranslation("knowledge");
  const storageOff = useFileStorageOff();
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
    <li className={`overflow-hidden rounded-xl border ${isFlagged ? "border-warning/60" : "border-border"}`}>
      <div className="space-y-2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 basis-48">
            <p className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-txt-1">{submission.studentName}</span>
              {isFlagged && (
                <span title={t("practical.antiCheatFlagTitle")}>
                  <StatusBadge variant="warning" label={t("practical.antiCheatFlag")} />
                </span>
              )}
            </p>
            <p className="text-xs text-txt-4">{submission.smer} {submission.indexNumber}/{submission.enrollmentYear}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {submission.score !== null && (
              <span className="text-sm font-semibold text-good">{submission.score} {t("practical.scoreLabel")}</span>
            )}
            {!isGrading && (
              <Button size="sm" variant="secondary" icon={<Edit size={15} />} onClick={handleStartGrade}>{t("practical.gradeButton")}</Button>
            )}
          </div>
        </div>

        {submission.comment && !isGrading && (
          <p className="text-xs text-txt-3">{t("practical.commentPrefix")}{submission.comment}</p>
        )}

        {submission.files.length > 0 && (
          <ul className="space-y-1">
            {submission.files.map((file) => (
              <li key={file.id} className="flex items-center gap-2 rounded-lg border border-(--tapiz-card-border) py-1 pr-1 pl-3">
                <span className="min-w-0 flex-1 truncate text-sm text-txt-2">{file.fileName}</span>
                <Button size="sm" variant="ghost" icon={<Download size={15} />} disabled={storageOff} onClick={() => onDownloadFile(file.id)} title={t("practical.downloadTitle")} aria-label={`${t("practical.downloadTitle")}: ${file.fileName}`} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {isGrading && (
        <div className="space-y-3 border-t border-(--tapiz-card-border) p-3">
          <div className="grid grid-cols-1 gap-3">
            <div className="w-32">
              <FieldLabel htmlFor={`score-${submission.id}`}>{t("practical.pointsLabel")}</FieldLabel>
              <input id={`score-${submission.id}`} type="number" inputMode="decimal" value={score} onChange={(event) => setScore(event.target.value)} className="input-field w-full" />
            </div>
            <div>
              <FieldLabel htmlFor={`comment-${submission.id}`}>{t("practical.commentLabel")}</FieldLabel>
              <textarea id={`comment-${submission.id}`} rows={4} value={comment} onChange={(event) => setComment(event.target.value)} className="input-field w-full resize-y" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" icon={<X size={15} />} onClick={onCancelGrade} disabled={gradeMutation.isPending}>{t("practical.cancel")}</Button>
            <Button size="sm" icon={<Check size={15} />} loading={gradeMutation.isPending} onClick={() => gradeMutation.mutate()}>{t("practical.saveGrade")}</Button>
          </div>
        </div>
      )}
    </li>
  );
}
