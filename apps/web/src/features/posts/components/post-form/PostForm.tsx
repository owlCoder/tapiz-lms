import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { PostFormAttachmentsSection } from "./PostFormAttachmentsSection";
import { PostFormFields } from "./PostFormFields";
import { PostFormPollSection } from "./PostFormPollSection";
import { PostPublishToggle } from "./PostPublishToggle";
import { PostSchedulePanel } from "./PostSchedulePanel";
import { PostTemplateSection } from "./PostTemplateSection";
import type { PostFormProps } from "./types";
import { usePostFormManager } from "./usePostFormManager";
import { useTranslation } from "react-i18next";

export function PostForm({
  subjectId,
  post,
  isOpen = true,
  onDone,
  onCancel,
  invalidateKey,
}: PostFormProps) {
  const { t } = useTranslation("subjects");
  const manager = usePostFormManager({
    subjectId,
    post,
    onDone,
    invalidateKey,
  });

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={manager.isEdit ? t("posts.editModalTitle") : t("posts.newModalTitle")}
      subtitle={manager.isEdit ? t("posts.editEyebrow") : t("posts.createEyebrow")}
      icon={<Icon.FileText size={18} className="text-primary-300" />}
      closeLabel={t("posts.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            variant="primary"
            fullWidth
            icon={<Icon.Check size={14} />}
            loading={manager.savePending}
            onClick={manager.handleSave}
          >
            {manager.isEdit ? t("posts.saveChanges") : t("posts.createPost")}
          </Button>
          <Button
            variant="secondary"
            fullWidth
            icon={<Icon.X size={14} />}
            onClick={onCancel}
            disabled={manager.savePending}
          >
            {t("posts.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Create mode only: a template seeds a new post, and applying one over an existing
            post would silently overwrite content the assistant already published. */}
        {!manager.isEdit && (
          <div className="border-b border-border pb-4">
            <PostTemplateSection
              subjectId={subjectId}
              title={manager.title}
              content={manager.content}
              onApply={(template) => {
                if (template.title) manager.setTitle(template.title);
                manager.setContent(template.content);
                manager.setError(null);
              }}
            />
          </div>
        )}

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
          onFilesSelected={manager.handleFilesSelected}
          onDeleteAttachment={manager.handleDeleteAttachment}
          onDownloadAttachment={manager.handleDownload}
          onRemovePendingFile={manager.removePendingFile}
        />

        <div className="divide-y divide-border *:py-3 first:*:pt-0">
          <PostPublishToggle
            isPublished={manager.isPublished}
            onToggle={() => manager.setIsPublished(!manager.isPublished)}
          />

          {!manager.isEdit && (
            <PostFormPollSection
              hasPoll={manager.hasPoll}
              onTogglePoll={manager.togglePoll}
              pollOptions={manager.pollOptions}
              onPollOptionChange={manager.setPollOption}
              onAddPollOption={manager.addPollOption}
              onRemovePollOption={manager.removePollOption}
              pollClosesAt={manager.pollClosesAt}
              onPollClosesAtChange={manager.setPollClosesAt}
            />
          )}

          <PostSchedulePanel
            enabled={manager.showSchedule}
            onToggleEnabled={manager.toggleSchedule}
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
      </div>
    </SidePanel>
  );
}
