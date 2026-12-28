import { useState } from "react";
import { ConfirmDialog, Trash } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { MaterialAttachmentDto } from "../models/MaterialAttachmentDto";
import { MaterialFileRow } from "./MaterialFileRow";

interface MaterialAttachmentListProps {
  attachments: MaterialAttachmentDto[];
  onDownload: (attachmentId: number) => void;
  onDelete?: (attachmentId: number) => void;
  deletingId?: number | null;
  disabled?: boolean;
}

export function MaterialAttachmentList({ attachments, onDownload, onDelete, deletingId, disabled }: MaterialAttachmentListProps) {
  const { t } = useNamespace(["common", "subjects"]);
  // In edit mode this deletes the stored file immediately, so cancelling the material form
  // afterwards does not bring it back. The button also sits right next to Download.
  const [confirmId, setConfirmId] = useState<number | null>(null);
  if (attachments.length === 0) return null;

  return (
    <>
      <ul className="flex flex-col gap-1.5">
        {attachments.map((att) => (
          <MaterialFileRow
            key={att.id}
            name={att.fileName}
            size={att.size}
            removing={deletingId === att.id}
            disabled={disabled}
            onDownload={() => onDownload(att.id)}
            onRemove={onDelete ? () => setConfirmId(att.id) : undefined}
          />
        ))}
      </ul>

      {confirmId !== null && onDelete && (
        <ConfirmDialog
          title={t("subjects:materials.deleteFileTitle")}
          description={t("subjects:materials.deleteFileDesc")}
          confirmLabel={t("common:common.delete")}
          danger
          icon={<Trash size={16} />}
          onConfirm={() => { onDelete(confirmId); setConfirmId(null); }}
          onCancel={() => setConfirmId(null)}
        />
      )}
    </>
  );
}
