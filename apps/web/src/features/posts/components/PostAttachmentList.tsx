import { useTranslation } from "react-i18next";
import { Button, Download, FileText, Trash } from "@stative/ui";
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
  disabled?: boolean;
}

/** The files of a post, one per line; pressing a line downloads the file. */
export function PostAttachmentList({ attachments, onDownload, onDelete, deletingId, disabled }: PostAttachmentListProps) {
  const { t } = useTranslation("common");
  if (attachments.length === 0) return null;

  return (
    <ul className="overflow-hidden rounded-[10px] border border-border">
      {attachments.map((attachment) => (
        <li key={attachment.id} className="flex items-center border-t border-border first:border-t-0">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDownload(attachment.id)}
            title={t("common.download")}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-ink-300/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText size={15} className="shrink-0 text-txt-3" />
            <span className="min-w-0 flex-1 truncate text-txt-1">{attachment.fileName}</span>
            <span className="shrink-0 font-mono text-xs text-txt-3">{formatSize(attachment.size)}</span>
            <Download size={15} className="shrink-0 text-txt-3" />
          </button>
          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              icon={<Trash size={15} />}
              title={t("common.delete")}
              aria-label={`${t("common.delete")}: ${attachment.fileName}`}
              loading={deletingId === attachment.id}
              disabled={disabled}
              onClick={() => onDelete(attachment.id)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
