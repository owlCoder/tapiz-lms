import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { PostFormAttachmentsSection } from "../post-form/PostFormAttachmentsSection";
import { PostFormFields } from "../post-form/PostFormFields";
import { PostPublishToggle } from "../post-form/PostPublishToggle";
import type { PostEditorModalProps } from "./types";
import { usePostEditorModalManager } from "./usePostEditorModalManager";

export function PostEditorModal({ subjectId, post, isOpen = true, onClose }: PostEditorModalProps) {
  const { t } = useTranslation("subjects");
  const manager = usePostEditorModalManager({ subjectId, post, onClose });

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={manager.isEdit ? t("posts.editModalTitle") : t("posts.newModalTitle")}
      subtitle={manager.isEdit ? t("posts.editEyebrow") : t("posts.createEyebrow")}
      icon={<Icon.Edit size={18} className="text-primary-300" />}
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
          <Button variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={onClose} disabled={manager.savePending}>
            {t("posts.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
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

        <PostPublishToggle
          isPublished={manager.isPublished}
          onToggle={() => manager.setIsPublished(!manager.isPublished)}
        />

        <FormError message={manager.error} />
      </div>
    </SidePanel>
  );
}
