import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PostForm } from "../post-form";
import { PostAttachmentList } from "../PostAttachmentList";
import { Button } from "../../../../shared/components/ui/forms/Button";
import * as Icon from "../../../../shared/components/icons";
import { postService } from "../../services/postService";
import { useToast } from "../../../../shared/hooks/useToast";
import type { PostDetailDto } from "../../models/PostDetailDto";
import type { AssistantPostRowProps } from "./types";
import { timeAgo } from "./utils";

export function AssistantPostRow({
  post,
  isEditing,
  subjectId,
  invalidateKey,
  onStartEdit,
  onCancelEdit,
  onDelete,
  onTogglePublish,
}: AssistantPostRowProps) {
  const { t } = useTranslation("subjects");
  const [editPost, setEditPost] = useState<PostDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const { showToast } = useToast();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch {
      showToast("Greška pri preuzimanju fajla", false);
    }
  };

  const handleStartEdit = async () => {
    setLoadingEdit(true);
    try {
      const response = await postService.get(post.id);
      setEditPost(response.data);
      onStartEdit();
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleDone = () => {
    setEditPost(null);
    onCancelEdit();
  };

  return (
    <div className="border border-[var(--color-border-hi)] bg-[var(--color-ink-200)]">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 shrink-0 border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.08)] p-2">
            <Icon.FileText size={14} className="text-[var(--color-primary-300)]" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[var(--color-txt-1)]">{post.title}</span>
              <span
                className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-semibold ${
                  post.isPublished
                    ? "border-[rgba(77,214,163,0.25)] bg-[rgba(77,214,163,0.1)] text-[var(--color-good)]"
                    : "border-[var(--color-border-hi)] bg-transparent text-[var(--color-txt-4)]"
                }`}
              >
                {post.isPublished ? "Objavljeno" : "Nacrt"}
              </span>
            </div>

            {post.contentPreview && <p className="line-clamp-2 text-xs text-[var(--color-txt-3)]">{post.contentPreview}</p>}

            <div className="flex items-center gap-3 text-[11px] text-[var(--color-txt-4)]">
              <span>{timeAgo(post.createdAt)}</span>
              {post.attachmentCount > 0 && (
                <span className="flex items-center gap-1">
                  <Icon.FileText size={10} />
                  {post.attachmentCount} {post.attachmentCount === 1 ? "fajl" : "fajlova"}
                </span>
              )}
            </div>

            {post.attachments.length > 0 && (
              <div className="mt-0.5">
                <PostAttachmentList attachments={post.attachments} onDownload={handleDownload} />
              </div>
            )}
          </div>
        </div>

        <div className="shrink-0 self-start pl-9 sm:pl-0 flex items-center gap-2" onClick={(event) => event.stopPropagation()}>
          <Button
            variant="secondary"
            size="xs"
            icon={loadingEdit ? undefined : <Icon.Edit size={11} />}
            loading={loadingEdit}
            onClick={handleStartEdit}
          >
            Izmeni
          </Button>
          <Button
            variant={post.isPublished ? "outline-secondary" : "success"}
            size="xs"
            icon={post.isPublished ? <Icon.EyeOff size={11} /> : <Icon.Eye size={11} />}
            onClick={onTogglePublish}
          >
            {post.isPublished ? "Nacrt" : "Objavi"}
          </Button>
          <Button variant="danger" size="xs" icon={<Icon.Trash size={11} />} onClick={onDelete}>
            {t("posts.delete")}
          </Button>
        </div>
      </div>

      {isEditing && editPost && (
        <PostForm
          subjectId={subjectId}
          post={editPost}
          onDone={handleDone}
          onCancel={handleDone}
          invalidateKey={invalidateKey}
          inline
        />
      )}
    </div>
  );
}
