import { useTranslation } from "react-i18next";
import * as Icon from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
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
  if (attachments.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="flex items-center gap-2 border border-[var(--color-border)] bg-[var(--color-ink-300)] px-2.5 py-1.5"
        >
          <Icon.FileText size={13} className="shrink-0 text-[var(--color-primary-300)]" />
          <span className="flex-1 truncate text-xs text-[var(--color-txt-2)]">
            {att.fileName}
          </span>
          <span className="shrink-0 text-[10px] text-[var(--color-txt-4)]">
            {formatSize(att.size)}
          </span>
          <div className="flex items-center gap-1 shrink-0">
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
                onClick={() => onDelete(att.id)}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
