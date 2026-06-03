import { FormError } from "../../../../shared/components/ui/feedback/FormError";
import { MaterialFormActions } from "./MaterialFormActions";
import { MaterialFormAttachmentsSection } from "./MaterialFormAttachmentsSection";
import { MaterialFormFields } from "./MaterialFormFields";
import { MaterialFormHeader } from "./MaterialFormHeader";
import { MaterialSchedulePanel } from "./MaterialSchedulePanel";
import { useMaterialFormManager } from "./useMaterialFormManager";
import type { MaterialFormProps } from "./types";
import { useTranslation } from "react-i18next";

export function MaterialForm({
  subjectId,
  material,
  onDone,
  onCancel,
  invalidateKey,
  inline = false,
  folderSuggestions = [],
}: MaterialFormProps) {
  const { t } = useTranslation("subjects");
  const manager = useMaterialFormManager({
    subjectId,
    material,
    onDone,
    invalidateKey,
  });

  return (
    <div
      className={
        inline
          ? "flex flex-col gap-4 border-t border-[var(--color-border)] bg-[var(--color-ink-300)] p-4"
          : "form-panel flex flex-col gap-4"
      }
    >
      {!inline && <MaterialFormHeader isEdit={manager.isEdit} />}

      <MaterialFormFields
        title={manager.title}
        description={manager.description}
        folder={manager.folder}
        folderSuggestions={folderSuggestions}
        onTitleChange={(value) => {
          manager.setTitle(value);
          manager.setError(null);
        }}
        onDescriptionChange={manager.setDescription}
        onFolderChange={manager.setFolder}
      />

      <MaterialFormAttachmentsSection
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
        <span className="font-mono text-[10px] uppercase tracking-[.12em] text-txt-4">
          {t("materials.scheduleInlineLabel")}
        </span>
        <MaterialSchedulePanel
          publishAt={manager.publishAt}
          setPublishAt={manager.setPublishAt}
          expiresAt={manager.expiresAt}
          setExpiresAt={manager.setExpiresAt}
          notifyOnPublish={manager.notifyOnPublish}
          setNotifyOnPublish={manager.setNotifyOnPublish}
          onClear={manager.clearSchedule}
        />
      </div>

      <FormError message={manager.error} />

      <MaterialFormActions
        isEdit={manager.isEdit}
        savePending={manager.savePending}
        onSave={manager.handleSave}
        onCancel={onCancel}
      />
    </div>
  );
}
