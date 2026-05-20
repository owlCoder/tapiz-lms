import { useTranslation } from "react-i18next";
import * as Icon from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { PostAttachmentList } from "./PostAttachmentList";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { postService } from "../services/postService";
import { useToast } from "../../../shared/hooks/useToast";
import type { PostSummaryDto } from "../models/PostSummaryDto";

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
  const { t } = useTranslation("subjects");
  const { toast, showToast } = useToast();

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      showToast(t("posts.downloadError"), false);
    }
  };

  return (
    <>
    <div
      className="flex flex-col"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border-hi)",
        animation: "var(--animate-fade-in-up)",
      }}
    >
      {/* Top accent */}
      <div style={{ height: 2, background: post.isPublished ? "rgba(77,214,163,0.35)" : "rgba(94,231,255,0.18)" }} />

      <div className="flex flex-col gap-3 p-4">
        {/* Title row */}
        <div className="flex items-start gap-3">
          <div
            className="p-2 shrink-0 mt-0.5"
            style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.12)" }}
          >
            <Icon.FileText size={14} style={{ color: "var(--color-primary-300)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-sm truncate" style={{ color: "var(--color-txt-1)" }}>
                {post.title}
              </p>
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 shrink-0"
                style={post.isPublished
                  ? { background: "rgba(77,214,163,0.1)", color: "var(--color-good)", border: "1px solid rgba(77,214,163,0.25)" }
                  : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
                }
              >
                {post.isPublished ? t("posts.published") : t("posts.draft")}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-0.5 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
              <span>{timeAgo(post.createdAt)}</span>
              {post.attachmentCount > 0 && (
                <span className="flex items-center gap-1">
                  <Icon.FileText size={10} />
                  {t("posts.files_other", { count: post.attachmentCount })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Content preview */}
        {post.contentPreview && (
          <p
            className="text-xs leading-relaxed line-clamp-3"
            style={{ color: "var(--color-txt-3)", paddingLeft: "2.25rem" }}
          >
            {post.contentPreview}
          </p>
        )}

        {/* Attachments */}
        {post.attachments.length > 0 && (
          <div style={{ paddingLeft: "2.25rem" }}>
            <PostAttachmentList
              attachments={post.attachments}
              onDownload={handleDownload}
            />
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        className="flex items-center justify-between px-4 py-2"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <Button variant="ghost" size="xs" iconRight={<Icon.ChevronRight size={11} />} onClick={onView}>
          {t("posts.readMore")}
        </Button>

        {isAssistant && (
          <div className="flex items-center gap-1" onClick={e => e.stopPropagation()}>
            <Button variant="secondary" size="xs" icon={<Icon.Edit size={11} />} onClick={onEdit}>
              {t("posts.edit")}
            </Button>
            <Button
              variant={post.isPublished ? "outline-secondary" : "success"}
              size="xs"
              icon={post.isPublished ? <Icon.EyeOff size={11} /> : <Icon.Eye size={11} />}
              onClick={onTogglePublish}
            >
              {post.isPublished ? t("posts.makeDraft") : t("posts.publish")}
            </Button>
            <Button variant="danger" size="xs" icon={<Icon.Trash size={11} />} onClick={onDelete} />
          </div>
        )}
      </div>
    </div>
    {toast && <Toast message={toast.message} ok={toast.ok} durationMs={toast.durationMs} />}
    </>
  );
}
