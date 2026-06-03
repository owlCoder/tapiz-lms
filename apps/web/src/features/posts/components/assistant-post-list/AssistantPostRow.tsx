import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PostForm } from "../post-form";
import { PostAttachmentList } from "../PostAttachmentList";
import { ActionMenu } from "../../../../shared/components/ui/actions/ActionMenu";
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
  const { t, i18n } = useTranslation("subjects");
  const [editPost, setEditPost] = useState<PostDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const { showToast } = useToast();
  const locale = i18n.language === "sr" ? "sr-Latn-RS" : i18n.language === "sr-Cyrl" ? "sr-Cyrl-RS" : i18n.language;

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
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-300">
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 shrink-0 border border-primary-300/12 bg-primary-300/8 p-2">
            <Icon.FileText size={14} className="text-primary-300" />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-txt-1">{post.title}</span>
              <span
                className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-semibold ${
                  post.isPublished
                    ? "border-good/25 bg-good/10 text-good"
                    : "border-border-hi bg-transparent text-txt-4"
                }`}
              >
                {post.isPublished ? t("posts.published") : t("posts.draft")}
              </span>
            </div>

            {post.contentPreview && <p className="line-clamp-2 text-xs text-txt-3">{post.contentPreview}</p>}

            <div className="flex items-center gap-3 text-[11px] text-txt-4">
              <span>{timeAgo(post.createdAt)}</span>
              {post.attachmentCount > 0 && (
                <span className="flex items-center gap-1">
                  <Icon.FileText size={10} />
                  {t("posts.files_other", { count: post.attachmentCount })}
                </span>
              )}
              {post.publishAt && new Date(post.publishAt) > new Date() && (
                <span className="inline-flex items-center gap-1 border border-signal-400/30 bg-signal-400/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[.12em] text-signal-400">
                  {t("posts.scheduled")} &middot;{" "}
                  {new Date(post.publishAt).toLocaleString(locale, {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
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

        <div className="shrink-0 self-start pl-9 sm:pl-0" onClick={(event) => event.stopPropagation()}>
          <ActionMenu
            label={t("posts.actions")}
            icon={<Icon.Gear size={12} />}
            items={[
              {
                key: "edit",
                label: t("posts.edit"),
                icon: <Icon.Edit size={14} />,
                loading: loadingEdit,
                onSelect: handleStartEdit,
              },
              {
                key: "publish",
                label: post.isPublished ? t("posts.makeDraft") : t("posts.publish"),
                icon: post.isPublished ? <Icon.EyeOff size={14} /> : <Icon.Eye size={14} />,
                onSelect: onTogglePublish,
              },
              {
                key: "delete",
                label: t("posts.delete"),
                icon: <Icon.Trash size={14} />,
                danger: true,
                onSelect: onDelete,
              },
            ]}
          />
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
