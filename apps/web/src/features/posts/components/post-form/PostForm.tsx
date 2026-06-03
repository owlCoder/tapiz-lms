import { FormError } from "../../../../shared/components/ui/feedback/FormError";
import { PostFormActions } from "./PostFormActions";
import { PostFormAttachmentsSection } from "./PostFormAttachmentsSection";
import { PostFormFields } from "./PostFormFields";
import { PostFormHeader } from "./PostFormHeader";
import { PostPublishToggle } from "./PostPublishToggle";
import { PostSchedulePanel } from "./PostSchedulePanel";
import type { PostFormProps } from "./types";
import { usePostFormManager } from "./usePostFormManager";
import { useTranslation } from "react-i18next";

export function PostForm({
  subjectId,
  post,
  onDone,
  onCancel,
  invalidateKey,
  inline = false,
}: PostFormProps) {
  const { t } = useTranslation("subjects");
  const manager = usePostFormManager({
    subjectId,
    post,
    onDone,
    invalidateKey,
  });

  return (
    <div
      className={
        inline
          ? "flex flex-col gap-4 border-t border-[var(--color-border)] bg-[var(--color-ink-300)] p-4"
          : "flex flex-col gap-4 border border-[var(--color-border-hi)] border-t-2 border-t-[var(--color-primary-300)] bg-[var(--color-ink-200)] p-4"
      }
    >
      {!inline && <PostFormHeader isEdit={manager.isEdit} />}

      <PostFormFields
        title={manager.title}
        content={manager.content}
        onTitleChange={(value) => {
          manager.setTitle(value);
          manager.setError(null);
        }}
        onContentChange={manager.setContent}
      />

      <PostFormAttachmentsSection
        isEdit={manager.isEdit}
        attachments={manager.attachments}
        pendingFiles={manager.pendingFiles}
        uploadingFile={manager.uploadingFile}
        deletingId={manager.deletingId}
        fileInputRef={manager.fileInputRef}
        onFileSelect={manager.handleFileSelect}
        onDeleteAttachment={manager.handleDeleteAttachment}
        onDownloadAttachment={manager.handleDownload}
        onRemovePendingFile={manager.removePendingFile}
        onOpenFilePicker={manager.openFilePicker}
      />

      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <PostPublishToggle
            isPublished={manager.isPublished}
            onToggle={() => manager.setIsPublished(!manager.isPublished)}
          />
          <span className="font-mono text-[10px] uppercase tracking-[.12em] text-txt-4">
            {t("posts.scheduleInlineLabel")}
          </span>
        </div>
        <PostSchedulePanel
          publishAt={manager.publishAt}
          setPublishAt={manager.setPublishAt}
          expiresAt={manager.expiresAt}
          setExpiresAt={manager.setExpiresAt}
          notifyOnPublish={manager.notifyOnPublish}
          setNotifyOnPublish={manager.setNotifyOnPublish}
          publishToAllGroups={manager.publishToAllGroups}
          setPublishToAllGroups={manager.setPublishToAllGroups}
          onClear={manager.clearSchedule}
        />
      </div>

      <FormError message={manager.error} />

      <PostFormActions
        isEdit={manager.isEdit}
        savePending={manager.savePending}
        onSave={manager.handleSave}
        onCancel={onCancel}
      />
    </div>
  );
}
