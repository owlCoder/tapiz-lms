import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "../../services/knowledgeService";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Skeleton } from "../../../../shared/components/ui/skeleton/Skeleton";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { PostEditor } from "../../../posts/components/PostEditor";
import * as Icon from "../../../../shared/components/icons";
import type { SubmissionDto } from "../../models/PracticalActivity";

function isJsonContent(s: string) {
  try { const p = JSON.parse(s); return p && typeof p === "object"; } catch { return false; }
}

interface Props {
  activityId: number;
  subjectId: number;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleString("sr-RS", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function PracticalActivityDetail({ activityId, subjectId }: Props) {
  const { t } = useTranslation("knowledge");
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteAttId, setConfirmDeleteAttId] = useState<number | null>(null);

  const { data: activity, isLoading } = useQuery({
    queryKey: qk.practicalActivity(activityId),
    queryFn: () => practicalService.get(activityId).then(r => r.data),
  });

  const { data: submissions = [], isLoading: subsLoading } = useQuery({
    queryKey: qk.practicalSubmissions(activityId),
    queryFn: () => practicalService.getAllSubmissions(activityId).then(r => r.data),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => practicalService.uploadAttachment(activityId, file),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practicalActivity(activityId) });
      qc.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
    },
  });

  const deleteAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) => practicalService.deleteAttachment(activityId, attachmentId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.practicalActivity(activityId) });
      qc.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      setConfirmDeleteAttId(null);
    },
  });

  const downloadAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) => practicalService.getAttachmentDownloadUrl(attachmentId).then(r => r.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
  });

  const downloadSubmissionFileMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then(r => r.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
  });

  const [gradingId, setGradingId] = useState<number | null>(null);

  if (isLoading) return (
    <div className="space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="flex items-center gap-2"><Skeleton className="h-4 w-48" /><Skeleton className="h-4 w-20" /></div>
        <Skeleton className="h-3 w-64" />
      </div>
      <div className="space-y-1">{[0, 1].map(i => <div key={i} className="px-3 py-2" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}><Skeleton className="h-4 w-40" /></div>)}</div>
      <div className="space-y-2">{[0, 1, 2].map(i => <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}><Skeleton className="h-4 w-full" /></div>)}</div>
    </div>
  );
  if (!activity) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>{activity.title}</h3>
          <span className="text-[10px] px-1.5 py-0.5 font-mono"
            style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-3)" }}>
            {activity.activityType}
          </span>
        </div>
        <div className="flex flex-wrap gap-4 text-xs" style={{ color: "var(--color-txt-4)" }}>
          <span>{t("practical.visibleFrom")} {formatDate(activity.visibleFrom)}</span>
          <span>{t("practical.uploadRange", { from: formatDate(activity.uploadsOpenAt), to: formatDate(activity.uploadsCloseAt) })}</span>
          <span>{t("practical.maxSize", { size: activity.maxFileSizeMb })}</span>
        </div>
        {activity.description && (
          isJsonContent(activity.description)
            ? <div className="mt-2"><PostEditor content={activity.description} onChange={() => {}} readOnly /></div>
            : <p className="text-sm mt-2 whitespace-pre-wrap" style={{ color: "var(--color-txt-2)" }}>{activity.description}</p>
        )}
      </div>

      {/* Task attachments */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold" style={{ color: "var(--color-txt-3)" }}>{t("practical.taskFiles", { count: activity.attachments.length })}</p>
          <div>
            <input ref={fileInputRef} type="file" className="hidden" onChange={e => {
              const f = e.target.files?.[0];
              if (f) uploadMutation.mutate(f);
              e.target.value = "";
            }} />
            <Button size="xs" variant="ghost" icon={<Icon.Plus size={12} />} loading={uploadMutation.isPending}
              onClick={() => fileInputRef.current?.click()}>
              {t("practical.addFile")}
            </Button>
          </div>
        </div>
        {activity.attachments.length === 0 ? (
          <p className="text-xs py-3 text-center" style={{ color: "var(--color-txt-4)", border: "1px dashed var(--color-border-hi)" }}>
            {t("practical.noAttachments")}
          </p>
        ) : (
          <div className="space-y-1">
            {activity.attachments.map(att => (
              <div key={att.id} className="flex items-center justify-between px-3 py-2"
                style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
                <div>
                  <p className="text-xs font-medium" style={{ color: "var(--color-txt-1)" }}>{att.fileName}</p>
                  <p className="text-[10px]" style={{ color: "var(--color-txt-4)" }}>{formatBytes(att.size)}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="xs" variant="ghost" icon={<Icon.Download size={12} />}
                    loading={downloadAttachmentMutation.isPending}
                    onClick={() => downloadAttachmentMutation.mutate(att.id)} title={t("practical.downloadTitle")} />
                  <Button size="xs" variant="outline-danger" icon={<Icon.Trash size={12} />}
                    onClick={() => setConfirmDeleteAttId(att.id)} title={t("practical.deleteFileTitle")} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Submissions */}
      <div>
        <p className="text-xs font-semibold mb-2" style={{ color: "var(--color-txt-3)" }}>
          {t("practical.submissions", { count: submissions.length })}
        </p>
        {subsLoading ? (
          <div className="space-y-2 animate-pulse">
            {[0, 1, 2].map(i => (
              <div key={i} className="px-4 py-3" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
                <div className="flex items-center justify-between">
                  <div className="space-y-1.5"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-20" /></div>
                  <Skeleton className="h-6 w-14" />
                </div>
              </div>
            ))}
          </div>
        ) : submissions.length === 0 ? (
          <p className="text-xs py-4 text-center" style={{ color: "var(--color-txt-4)", border: "1px dashed var(--color-border-hi)" }}>
            {t("practical.noSubmissions")}
          </p>
        ) : (
          <div className="space-y-2">
            {submissions.map(sub => (
              <SubmissionRow
                key={sub.id}
                submission={sub}
                isGrading={gradingId === sub.id}
                onStartGrade={() => setGradingId(sub.id)}
                onCancelGrade={() => setGradingId(null)}
                onGraded={() => {
                  qc.invalidateQueries({ queryKey: qk.practicalSubmissions(activityId) });
                  setGradingId(null);
                }}
                onDownloadFile={(fid) => downloadSubmissionFileMutation.mutate(fid)}
              />
            ))}
          </div>
        )}
      </div>

      {confirmDeleteAttId !== null && (
        <ConfirmDialog
          title={t("practical.deleteFileConfirmTitle")}
          description={t("practical.deleteFileConfirmDesc")}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteAttachmentMutation.isPending}
          onConfirm={() => deleteAttachmentMutation.mutate(confirmDeleteAttId)}
          onCancel={() => setConfirmDeleteAttId(null)}
        />
      )}
    </div>
  );
}

function SubmissionRow({ submission, isGrading, onStartGrade, onCancelGrade, onGraded, onDownloadFile }: {
  submission: SubmissionDto;
  isGrading: boolean;
  onStartGrade: () => void;
  onCancelGrade: () => void;
  onGraded: () => void;
  onDownloadFile: (fileId: number) => void;
}) {
  const { t } = useTranslation("knowledge");
  const [score, setScore] = useState(submission.score?.toString() ?? "");
  const [comment, setComment] = useState(submission.comment ?? "");

  const gradeMutation = useMutation({
    mutationFn: () => practicalService.gradeSubmission(submission.id, {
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
    <div style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium" style={{ color: "var(--color-txt-1)" }}>{submission.studentName}</p>
            <p className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>{submission.smer} {submission.indexNumber}/{submission.enrollmentYear}</p>
          </div>
          <div className="flex items-center gap-2">
            {submission.score !== null && (
              <span className="text-sm font-semibold" style={{ color: "var(--color-good)" }}>{submission.score} {t("practical.scoreLabel")}</span>
            )}
            {!isGrading && (
              <Button size="xs" variant="outline-primary" onClick={handleStartGrade}>{t("practical.gradeButton")}</Button>
            )}
          </div>
        </div>

        {submission.comment && !isGrading && (
          <p className="text-xs italic" style={{ color: "var(--color-txt-3)" }}>{t("practical.commentPrefix")}{submission.comment}</p>
        )}

        {submission.files.length > 0 && (
          <div className="space-y-1 pl-2">
            {submission.files.map(f => (
              <div key={f.id} className="flex items-center justify-between">
                <span className="text-xs" style={{ color: "var(--color-txt-2)" }}>{f.fileName}</span>
                <Button size="xs" variant="ghost" icon={<Icon.Download size={11} />} onClick={() => onDownloadFile(f.id)} title={t("practical.downloadTitle")} />
              </div>
            ))}
          </div>
        )}
      </div>

      {isGrading && (
        <div
          className="px-4 py-3 space-y-3"
          style={{ borderTop: "1px solid var(--color-border-hi)", background: "var(--color-ink-200)" }}
        >
          <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>{t("practical.gradeSection")}</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-txt-3)" }}>{t("practical.pointsLabel")}</label>
              <input
                type="number"
                value={score}
                onChange={e => setScore(e.target.value)}
                className="w-full px-3 py-2 text-sm outline-none"
                style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: "var(--color-txt-3)" }}>{t("practical.commentLabel")}</label>
              <input
                value={comment}
                onChange={e => setComment(e.target.value)}
                className="w-full px-3 py-2 text-sm outline-none"
                style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" }}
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
            <Button variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onCancelGrade} disabled={gradeMutation.isPending}>
              {t("practical.cancel")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
