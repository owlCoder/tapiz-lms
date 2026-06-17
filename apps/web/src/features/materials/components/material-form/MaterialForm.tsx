import { FormError } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { MaterialFormAttachmentsSection } from "./MaterialFormAttachmentsSection";
import { MaterialFormFields } from "./MaterialFormFields";
import { MaterialSchedulePanel } from "./MaterialSchedulePanel";
import { useMaterialFormManager } from "./useMaterialFormManager";
import type { MaterialFormProps } from "./types";
import { useTranslation } from "react-i18next";

export function MaterialForm({
  subjectId,
  material,
  isOpen = true,
  onDone,
  onCancel,
  invalidateKey,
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
    <SidePanel
      isOpen={isOpen}
      onClose={onCancel}
      title={manager.isEdit ? t("materials.formTitleEdit") : t("materials.formTitleNew")}
      subtitle={manager.isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
      icon={<Icon.Layers size={18} className="text-primary-300" />}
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
            {manager.isEdit ? t("materials.saveChanges") : t("materials.createMaterial")}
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
      </div>
    </SidePanel>
  );
}
