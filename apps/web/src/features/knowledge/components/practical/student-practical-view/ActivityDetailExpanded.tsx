import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { qk } from "../../../../../shared/queryKeys";
import { practicalService } from "../../../services/knowledgeService";
import { Button } from "../../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../../shared/components/ui/modals/ConfirmDialog";
import { Skeleton } from "../../../../../shared/components/ui/skeleton/Skeleton";
import { PostEditor } from "../../../../posts/components/PostEditor";
import * as Icon from "../../../../../shared/components/icons";
import { formatBytes, isJsonContent } from "./utils";

interface ActivityDetailExpandedProps {
  activityId: number;
  uploadOpen: boolean;
}

export function ActivityDetailExpanded({ activityId, uploadOpen }: ActivityDetailExpandedProps) {
  const { t } = useTranslation("knowledge");
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteFileId, setConfirmDeleteFileId] = useState<number | null>(null);

  const { data: activity, isLoading: activityLoading } = useQuery({
    queryKey: qk.practicalActivity(activityId),
    queryFn: () => practicalService.get(activityId).then((response) => response.data),
  });

  const { data: submission, isLoading: submissionLoading } = useQuery({
    queryKey: qk.mySubmission(activityId),
    queryFn: () => practicalService.getMySubmission(activityId).then((response) => response.data),
  });

  const uploadMutation = useMutation({
    mutationFn: (file: File) => practicalService.uploadFile(activityId, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.mySubmission(activityId) }),
  });

  const deleteMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.deleteFile(activityId, fileId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: qk.mySubmission(activityId) });
      setConfirmDeleteFileId(null);
    },
  });

  const downloadAttachmentMutation = useMutation({
    mutationFn: (attachmentId: number) =>
      practicalService.getAttachmentDownloadUrl(attachmentId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
  });

  const downloadFileMutation = useMutation({
    mutationFn: (fileId: number) => practicalService.getFileDownloadUrl(fileId).then((response) => response.data.url),
    onSuccess: (url) => window.open(url, "_blank"),
  });

  if (activityLoading || submissionLoading) {
    return (
      <div className="space-y-3 border-x border-b border-[var(--color-border-hi)] bg-[var(--color-ink-400)] px-4 py-4 animate-pulse">
        <Skeleton className="h-3 w-48" />
        <Skeleton className="h-8 w-full" />
      </div>
    );
  }

  if (!activity) return null;

  return (
    <div className="space-y-4 border-x border-b border-[var(--color-border-hi)] bg-[var(--color-ink-400)] px-4 py-4">
      {activity.description && (
        <div>
          <p className="mb-1 text-xs font-semibold text-[var(--color-txt-3)]">Opis zadatka</p>
          {isJsonContent(activity.description) ? (
            <PostEditor content={activity.description} onChange={() => {}} readOnly />
          ) : (
            <p className="whitespace-pre-wrap text-sm text-[var(--color-txt-2)]">{activity.description}</p>
          )}
        </div>
      )}

      {activity.attachments.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-[var(--color-txt-3)]">Fajlovi zadatka</p>
          <div className="space-y-1">
            {activity.attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="flex items-center justify-between border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-2"
              >
                <div>
                  <p className="text-xs font-medium text-[var(--color-txt-1)]">{attachment.fileName}</p>
                  <p className="text-[10px] text-[var(--color-txt-4)]">{formatBytes(attachment.size)}</p>
                </div>
                <Button
                  size="xs"
                  variant="ghost"
                  icon={<Icon.Download size={12} />}
                  loading={downloadAttachmentMutation.isPending}
                  onClick={() => downloadAttachmentMutation.mutate(attachment.id)}
                  title={t("practical.downloadTitle")}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-[var(--color-txt-3)]">Vaša predaja</p>
          {uploadOpen && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadMutation.mutate(file);
                  event.target.value = "";
                }}
              />
              <Button
                size="xs"
                variant="ghost"
                icon={<Icon.Plus size={12} />}
                loading={uploadMutation.isPending}
                onClick={() => fileInputRef.current?.click()}
              >
                {t("practical.addFile")}
              </Button>
            </>
          )}
        </div>

        {!submission || submission.files.length === 0 ? (
          <p className="border border-dashed border-[var(--color-border-hi)] py-3 text-center text-xs text-[var(--color-txt-4)]">
            {uploadOpen ? "Niste predali nijedan fajl." : "Predaja je zatvorena."}
          </p>
        ) : (
          <div className="space-y-1">
            {submission.files.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between border border-[var(--color-border-hi)] bg-[var(--color-ink-300)] px-3 py-2"
              >
                <div>
                  <p className="text-xs font-medium text-[var(--color-txt-1)]">{file.fileName}</p>
                  <p className="text-[10px] text-[var(--color-txt-4)]">{formatBytes(file.size)}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="xs"
                    variant="ghost"
                    icon={<Icon.Download size={12} />}
                    loading={downloadFileMutation.isPending}
                    onClick={() => downloadFileMutation.mutate(file.id)}
                    title={t("practical.downloadTitle")}
                  />
                  {uploadOpen && (
                    <Button
                      size="xs"
                      variant="outline-danger"
                      icon={<Icon.Trash size={12} />}
                      onClick={() => setConfirmDeleteFileId(file.id)}
                      title={t("practical.deleteFileTitle")}
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {submission && submission.score !== null && (
          <div className="mt-3 border border-[var(--color-good)] bg-[rgba(77,214,163,0.06)] px-3 py-2">
            <p className="text-xs font-semibold text-[var(--color-good)]">Ocena: {submission.score} bod.</p>
            {submission.comment && <p className="mt-0.5 text-xs text-[var(--color-txt-2)]">{submission.comment}</p>}
          </div>
        )}
      </div>

      {confirmDeleteFileId !== null && (
        <ConfirmDialog
          title={t("practical.studentDeleteFileTitle")}
          description={t("practical.studentDeleteFileConfirmDesc")}
          confirmLabel={t("practical.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(confirmDeleteFileId)}
          onCancel={() => setConfirmDeleteFileId(null)}
        />
      )}
    </div>
  );
}
