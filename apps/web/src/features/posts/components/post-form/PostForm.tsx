import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, FormError, Megaphone, X } from "@stative/ui";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import { PostFormAttachmentsSection } from "./PostFormAttachmentsSection";
import { PostFormFields } from "./PostFormFields";
import { PostFormPollSection } from "./PostFormPollSection";
import { PostPublishToggle } from "./PostPublishToggle";
import { PostSchedulePanel } from "./PostSchedulePanel";
import { PostTemplateSection } from "./PostTemplateSection";
import type { PostFormProps } from "./types";
import { usePostFormManager } from "./usePostFormManager";

export function PostForm({ subjectId, subjectName, post, onDone, onCancel, invalidateKey }: PostFormProps) {
  const { t } = useTranslation("subjects");
  const manager = usePostFormManager({ subjectId, post, onDone, invalidateKey });
  const storageOff = useFileStorageOff();

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      // A stray press beside the dialog must not throw away a written post.
      closeOnBackdrop={false}
      size="2xl"
      title={manager.isEdit ? t("posts.editModalTitle") : t("posts.newModalTitle")}
      subtitle={subjectName}
      icon={<Megaphone size={20} />}
      footer={
        <>
          <Button type="button" variant="secondary" icon={<X size={14} />} onClick={onCancel} disabled={manager.savePending}>
            {t("posts.cancel")}
          </Button>
          <Button type="button" variant="primary" icon={<Check size={14} />} loading={manager.savePending} onClick={manager.handleSave}>
            {manager.isEdit ? t("posts.saveChanges") : t("posts.createPost")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <FormError message={manager.error} />
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <div className="flex min-w-0 flex-col gap-4">
            {/* A template seeds a new post; over an existing one it would overwrite what was published. */}
            {!manager.isEdit && (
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
              storageOff={storageOff}
              onFilesSelected={manager.handleFilesSelected}
              onDeleteAttachment={manager.handleDeleteAttachment}
              onDownloadAttachment={manager.handleDownload}
              onRemovePendingFile={manager.removePendingFile}
            />
          </div>
          <div className="min-w-0 divide-y divide-border *:py-3 first:*:pt-0">
            <PostPublishToggle isPublished={manager.isPublished} onToggle={() => manager.setIsPublished(!manager.isPublished)} />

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
        </div>
      </div>
    </BaseModal>
  );
}
