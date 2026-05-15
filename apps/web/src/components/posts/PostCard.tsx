import * as Icon from "../icons";
import { Tooltip } from "../ui/Tooltip";
import { Button } from "../ui/forms/Button";
import type { PostSummaryDto } from "../../models/posts/PostSummaryDto";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min  = Math.floor(diff / 60000);
  if (min < 1)   return "upravo";
  if (min < 60)  return `pre ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24)    return `pre ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7)     return `pre ${d} d`;
  return new Date(iso).toLocaleDateString("sr-RS");
}

interface PostCardProps {
  post: PostSummaryDto;
  isAssistant: boolean;
  onView: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onTogglePublish?: () => void;
}

export function PostCard({ post, isAssistant, onView, onEdit, onDelete, onTogglePublish }: PostCardProps) {
  return (
    <div
      className="card flex flex-col gap-3 cursor-pointer"
      style={{ animation: "var(--animate-fade-in-up)" }}
      onClick={onView}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div
          className="p-2.5 shrink-0"
          style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.15)" }}
        >
          <Icon.FileText size={18} style={{ color: "var(--color-primary-300)" }} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-sm truncate" style={{ color: "var(--color-txt-1)" }}>
              {post.title}
            </p>
            <span
              className="text-[10px] font-semibold px-2 py-0.5 shrink-0"
              style={post.isPublished
                ? { background: "rgba(77,214,163,0.1)", color: "var(--color-good)", border: "1px solid rgba(77,214,163,0.25)" }
                : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
              }
            >
              {post.isPublished ? "Objavljeno" : "Nacrt"}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-0.5 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
            <span>{timeAgo(post.createdAt)}</span>
            {post.attachmentCount > 0 && (
              <span className="flex items-center gap-1">
                <Icon.FileText size={10} />
                {post.attachmentCount} {post.attachmentCount === 1 ? "fajl" : "fajlova"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions — only for assistants */}
      {isAssistant && (
        <div
          className="flex items-center gap-1.5 flex-wrap pt-3"
          style={{ borderTop: "1px solid var(--color-border)" }}
          onClick={e => e.stopPropagation()}
        >
          <Tooltip text="Izmeni objavu">
            <Button variant="secondary" size="xs" icon={<Icon.Edit size={12} />} onClick={onEdit}>
              Izmena
            </Button>
          </Tooltip>
          <Tooltip text={post.isPublished ? "Prebaci u nacrt" : "Objavi studentima"}>
            <Button
              variant={post.isPublished ? "outline-secondary" : "success"}
              size="xs"
              icon={post.isPublished ? <Icon.EyeOff size={12} /> : <Icon.Eye size={12} />}
              onClick={onTogglePublish}
            >
              {post.isPublished ? "Nacrt" : "Objavi"}
            </Button>
          </Tooltip>
          <Tooltip text="Obriši objavu">
            <Button variant="danger" size="xs" icon={<Icon.Trash size={12} />} onClick={onDelete}>
              Brisanje
            </Button>
          </Tooltip>
        </div>
      )}
    </div>
  );
}
