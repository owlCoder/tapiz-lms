import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "../../../../shared/queryKeys";
import { practicalService } from "@tapizlabs/sdk/knowledge";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { Button } from "@tapizlabs/ui";
import { ConfirmDialog } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";
import { FileDropzone } from "@tapizlabs/ui";
import { PostEditor } from "../../../posts/components/PostEditor";
import { Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { PracticalActivityDetailSkeleton, SubmissionRow, formatBytes, formatDate, isJsonContent } from "./practical-activity-detail";

interface PracticalActivityDetailProps {
  activityId: number;
  subjectId: number;
  /** Auto-opens the submissions side panel on mount — used when arriving via a grading-queue deep link. */
  autoOpenSubmissions?: boolean;
}

export function PracticalActivityDetail({ activityId, subjectId, autoOpenSubmissions }: PracticalActivityDetailProps) {
  const { t } = useTranslation("knowledge");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const [confirmDeleteAttId, setConfirmDeleteAttId] = useState<number | null>(null);
  const [gradingId, setGradingId] = useState<number | null>(null);
  const [submissionsOpen, setSubmissionsOpen] = useState(!!autoOpenSubmissions);

  const { data: activity, isLoading } = useQuery({
    queryKey: qk.practicalActivity(activityId),
    queryFn: () => practicalService.get(activityId).then((response) => response.data),
  });

  const { data: submissions = [], isLoading: subsLoading } = useQuery({
    queryKey: qk.practicalSubmissions(activityId),
    queryFn: () => practicalService.getAllSubmissions(activityId).then((response) => response.data),
  });

  // AntiCheat: only fetched while the submissions panel is actually open (assistant is
  // reviewing) — no point paying the query cost while the panel is collapsed.
  const { data: duplicateGroups = [] } = useQuery({
    queryKey: qk.practicalDuplicates(activityId),
    queryFn: () => practicalService.getDuplicateGroups(activityId).then((response) => response.data),
    enabled: submissionsOpen,
  });
  const flaggedSubmissionIds = new Set(duplicateGroups.flatMap((g) => g.files.map((f) => f.submissionId)));

  const uploadMutation = useMutation({
    mutationFn: (file: File) => practicalService.uploadAttachment(activityId, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.practicalActivity(activityId) });
      queryClient.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
    },
  });

  const deleteAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) => practicalService.deleteAttachment(activityId, attachmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.practicalActivity(activityId) });
      queryClient.invalidateQueries({ queryKey: qk.practicalActivities(subjectId) });
      setConfirmDeleteAttId(null);
    },
  });

  const downloadAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) =>
      practicalService.getAttachmentDownloadUrl(attachmentId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  const downloadSubmissionFileMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
    onError: (e) => showToast(resolveApiError(e, t("practical.downloadError")), false),
  });

  if (isLoading) {
    return (
      <div className="border-x border-b border-border-hi bg-ink-200 px-4 py-4">
        <PracticalActivityDetailSkeleton />
      </div>
    );
  }
  if (!activity) return null;

  return (
    <div className="divide-y divide-border border-x border-b border-border-hi bg-ink-200 px-4">
      <div className="py-4">
        <div className="flex flex-wrap gap-4 text-xs text-txt-4">
          <span>
            {t("practical.visibleFrom")} {formatDate(activity.visibleFrom)}
          </span>
          <span>
            {t("practical.uploadRange", {
              from: formatDate(activity.uploadsOpenAt),
              to: formatDate(activity.uploadsCloseAt),
            })}
          </span>
          <span>{t("practical.maxSize", { size: activity.maxFileSizeMb })}</span>
        </div>
        {activity.description &&
          (isJsonContent(activity.description) ? (
            <div className="mt-2">
              <PostEditor content={activity.description} onChange={() => {}} readOnly />
            </div>
          ) : (
            <p className="mt-2 whitespace-pre-wrap text-sm text-txt-2">{activity.description}</p>
          ))}
      </div>

      <div className="py-4">
        <p className="mb-2 text-xs font-semibold text-txt-3">
          {t("practical.taskFiles", { count: activity.attachments.length })}
        </p>

        <div className="mb-3">
          <FileDropzone
            dropzoneSize="compact"
            title={t("practical.dropzoneTitle")}
            dragActiveTitle={t("practical.dropzoneDragActive")}
            description={t("practical.dropzoneDescription")}
            actionLabel={t("practical.addFile")}
            disabled={uploadMutation.isPending}
            onFilesSelected={(files) => {
              const file = files[0];
              if (file) uploadMutation.mutate(file);
            }}
          />
        </div>

        {activity.attachments.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border-hi py-3 text-center text-xs text-txt-4">
            {t("practical.noAttachments")}
          </p>
        ) : (
          <div className="space-y-1">
            {activity.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="rounded-md flex items-center justify-between border border-border-hi px-2.5 py-2 transition-colors hover:border-primary-300/40 hover:bg-ink-300"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon.FileText size={14} className="shrink-0 text-txt-4" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-txt-1">{attachment.fileName}</p>
                    <p className="text-[10px] text-txt-4">{formatBytes(attachment.size)}</p>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Icon.Download size={12} />}
                    loading={downloadAttachmentMutation.isPending}
                    onClick={() => downloadAttachmentMutation.mutate(attachment.id)}
                    title={t("practical.downloadTitle")}
                  />
                  <Button
                    size="xs"
                    variant="outline-danger"
                    icon={<Icon.Trash size={12} />}
                    onClick={() => setConfirmDeleteAttId(attachment.id)}
                    title={t("practical.deleteFileTitle")}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between py-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-300/8">
            <Icon.FileText size={15} className="text-primary-300" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-txt-1">{t("practical.submissions", { count: submissions.length })}</p>
            <p className="text-xs text-txt-4">{t("practical.submissionsTitle")}</p>
          </div>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="whitespace-nowrap"
          icon={<Icon.ChevronRight size={13} />}
          onClick={() => setSubmissionsOpen(true)}
        >
          {t("practical.open")}
        </Button>
      </div>

      <SidePanel
        isOpen={submissionsOpen}
        onClose={() => setSubmissionsOpen(false)}
        title={t("practical.submissionsTitle")}
        subtitle={t("practical.submissions", { count: submissions.length })}
        width="lg"
        icon={<Icon.FileText size={18} className="text-primary-300" />}
        closeLabel={t("practical.cancel")}
      >
        {subsLoading ? (
          <div className="space-y-2 animate-pulse">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="rounded-lg border border-border-hi bg-ink-300 px-4 py-3"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-6 w-14" />
                </div>
              </div>
            ))}
          </div>
        ) : submissions.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border-hi py-4 text-center text-xs text-txt-4">
            {t("practical.noSubmissions")}
          </p>
        ) : (
          <div className="space-y-2">
            <InfoBanner text={t("practical.antiCheatBanner")} variant="info" />
            {submissions.map((submission) => (
              <SubmissionRow
                key={submission.id}
                submission={submission}
                isGrading={gradingId === submission.id}
                isFlagged={flaggedSubmissionIds.has(submission.id)}
                onStartGrade={() => setGradingId(submission.id)}
                onCancelGrade={() => setGradingId(null)}
                onGraded={() => {
                  queryClient.invalidateQueries({ queryKey: qk.practicalSubmissions(activityId) });
                  setGradingId(null);
                }}
                onDownloadFile={(fileId) => downloadSubmissionFileMutation.mutate(fileId)}
              />
            ))}
          </div>
        )}
      </SidePanel>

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

