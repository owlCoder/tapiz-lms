import { useTranslation } from "react-i18next";
import { useToast } from "../../../../shared/hooks/useToast";
import { postService } from "@tapizlabs/sdk/resources/posts/postService";
import { PostCardContent } from "./PostCardContent";
import { PostCardFooter } from "./PostCardFooter";
import { PostCardHeader } from "./PostCardHeader";
import type { PostCardProps } from "./types";

export function PostCard({ post, isAssistant, onView, onEdit, onDelete, onTogglePublish }: PostCardProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch {
      showToast(t("posts.downloadError"), false);
    }
  };

  return (
    <div className="flex flex-col border border-[var(--color-border-hi)] bg-[var(--color-ink-200)] [animation:var(--animate-fade-in-up)]">
      <div className={post.isPublished ? "h-0.5 bg-[rgba(77,214,163,0.35)]" : "h-0.5 bg-[rgba(94,231,255,0.18)]"} />

      <div className="flex flex-col gap-3 p-4">
        <PostCardHeader post={post} />
        <PostCardContent post={post} onDownload={handleDownload} />
      </div>

      <PostCardFooter
        post={post}
        isAssistant={isAssistant}
        onView={onView}
        onEdit={onEdit}
        onDelete={onDelete}
        onTogglePublish={onTogglePublish}
      />
    </div>
  );
}

