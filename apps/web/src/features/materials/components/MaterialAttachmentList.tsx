import { useState } from "react";
import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import { Button, ConfirmDialog } from "@tapizlabs/ui";
import type { MaterialAttachmentDto } from "../models/MaterialAttachmentDto";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface MaterialAttachmentListProps {
  attachments: MaterialAttachmentDto[];
  onDownload: (attachmentId: number) => void;
  onDelete?: (attachmentId: number) => void;
  deletingId?: number | null;
}

export function MaterialAttachmentList({ attachments, onDownload, onDelete, deletingId }: MaterialAttachmentListProps) {
  const { t } = useTranslation("common");
  const { t: tSubjects } = useTranslation("subjects");
  // In edit mode this deletes the stored file immediately, so cancelling the material form
  // afterwards does not bring it back. The button also sits right next to Download.
  const [confirmId, setConfirmId] = useState<number | null>(null);
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="rounded-lg flex items-center gap-2 border border-border bg-ink-200 px-2.5 py-2"
        >
          <Icon.FileText size={14} className="shrink-0 text-primary-300" />
          <span className="min-w-0 flex-1 truncate text-xs text-txt-2" title={att.fileName}>
            {att.fileName}
          </span>
          <span className="shrink-0 text-3xs text-txt-4">
            {formatSize(att.size)}
          </span>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="xs"
              icon={<Icon.Download size={11} />}
              title={t("common.download")}
              onClick={() => onDownload(att.id)}
            />
            {onDelete && (
              <Button
                variant="ghost"
                size="xs"
                icon={<Icon.Trash size={11} />}
                title={t("common.delete")}
                loading={deletingId === att.id}
                onClick={() => setConfirmId(att.id)}
              />
            )}
          </div>
        </div>
      ))}

      {confirmId !== null && onDelete && (
        <ConfirmDialog
          title={tSubjects("materials.deleteFileTitle")}
          description={tSubjects("materials.deleteFileDesc")}
          confirmLabel={t("common.delete")}
          danger
          icon={<Icon.Trash size={16} />}
          onConfirm={() => { onDelete(confirmId); setConfirmId(null); }}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </div>
  );
}

