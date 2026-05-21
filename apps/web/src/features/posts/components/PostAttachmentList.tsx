import { useTranslation } from "react-i18next";
import * as Icon from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import type { PostAttachmentDto } from "../models/PostAttachmentDto";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface PostAttachmentListProps {
  attachments: PostAttachmentDto[];
  onDownload: (attachmentId: number) => void;
  onDelete?: (attachmentId: number) => void;
  deletingId?: number | null;
}

export function PostAttachmentList({ attachments, onDownload, onDelete, deletingId }: PostAttachmentListProps) {
  const { t } = useTranslation("common");
  if (attachments.length === 0) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="flex items-center gap-2 px-2.5 py-1.5"
          style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}
        >
          <Icon.FileText size={13} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
          <span className="text-xs flex-1 truncate" style={{ color: "var(--color-txt-2)" }}>
            {att.fileName}
          </span>
          <span className="text-[10px] shrink-0" style={{ color: "var(--color-txt-4)" }}>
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
              >
                {t("common.delete")}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
