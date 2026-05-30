import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { FormError } from "../../../../shared/components/ui/feedback/FormError";
import { BaseModal } from "../../../../shared/components/ui/modals/BaseModal";
import { PostFormAttachmentsSection } from "../post-form/PostFormAttachmentsSection";
import { PostFormFields } from "../post-form/PostFormFields";
import { PostPublishToggle } from "../post-form/PostPublishToggle";
import { PostEditorModalFooter } from "./PostEditorModalFooter";
import type { PostEditorModalProps } from "./types";
import { usePostEditorModalManager } from "./usePostEditorModalManager";

export function PostEditorModal({ subjectId, post, onClose }: PostEditorModalProps) {
  const { t } = useTranslation("subjects");
  const manager = usePostEditorModalManager({ subjectId, post, onClose });

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={manager.isEdit ? t("posts.editModalTitle") : t("posts.newModalTitle")}
      subtitle={manager.isEdit ? "IZMENA" : "KREIRANJE"}
      icon={<Icon.Edit size={18} />}
      size="xl"
      xShown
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

        <PostEditorModalFooter
          isEdit={manager.isEdit}
          savePending={manager.savePending}
          onCancel={onClose}
          onSave={manager.handleSave}
        />
      </div>
    </BaseModal>
  );
}

