import * as Icon from "../icons";
import type { PostAttachmentDto } from "../../models/posts/PostAttachmentDto";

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
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-col gap-1.5">
      {attachments.map((att) => (
        <div
          key={att.id}
          className="flex items-center gap-2 px-3 py-2"
          style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}
        >
          <Icon.FileText size={14} style={{ color: "var(--color-primary-300)", flexShrink: 0 }} />
          <span className="text-xs flex-1 truncate" style={{ color: "var(--color-txt-2)" }}>
            {att.fileName}
          </span>
          <span className="text-[10px] shrink-0" style={{ color: "var(--color-txt-4)" }}>
            {formatSize(att.size)}
          </span>
          <button
            type="button"
            title="Preuzmi fajl"
            onClick={() => onDownload(att.id)}
            className="w-6 h-6 flex items-center justify-center shrink-0 transition-colors"
            style={{ color: "var(--color-txt-3)" }}
            onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-primary-300)"}
            onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)"}
          >
            <Icon.Download size={12} />
          </button>
          {onDelete && (
            <button
              type="button"
              title="Obriši fajl"
              onClick={() => onDelete(att.id)}
              disabled={deletingId === att.id}
              className="w-6 h-6 flex items-center justify-center shrink-0 transition-colors"
              style={{ color: "var(--color-txt-4)", opacity: deletingId === att.id ? 0.5 : 1 }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = "var(--color-danger, #f87171)"}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = "var(--color-txt-4)"}
            >
              <Icon.Trash size={12} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
