import { useTranslation } from "react-i18next";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { postService } from "@tapizlabs/sdk/posts";
import { PostCardContent } from "./PostCardContent";
import { PostCardFooter } from "./PostCardFooter";
import { PostCardHeader } from "./PostCardHeader";
import type { PostCardProps } from "./types";

export function PostCard({ post, isAssistant, onView, onEdit, onDelete, onTogglePublish }: PostCardProps) {
  const { t } = useTranslation("subjects");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("posts.downloadError")), false);
    }
  };

  return (
    <div className="rounded-lg flex flex-col border border-border-hi bg-ink-200 [animation:var(--animate-fade-in-up)]">
      <div className={post.isPublished ? "h-0.5 bg-good/35" : "h-0.5 bg-primary-300/18"} />

      <div className="flex flex-col gap-3 p-4">
        <PostCardHeader post={post} />
        <PostCardContent post={post} isAssistant={isAssistant} onDownload={handleDownload} />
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

