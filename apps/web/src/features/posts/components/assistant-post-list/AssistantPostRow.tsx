import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PostForm } from "../post-form";
import { DeferredPanel } from "../../../../shared/components/overlays/DeferredPanel";
import { PostAttachmentList } from "../PostAttachmentList";
import { PostPollBlock } from "../post-card/PostPollBlock";
import { LIST_ROW_PADDING_CLASSNAME, LIST_ROW_SHELL_CLASSNAME } from "../../../../shared/components/ui/listRowStyles";
import { ActionMenu } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { postService } from "@tapizlabs/sdk/posts";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import type { PostDetailDto } from "../../models/PostDetailDto";
import type { AssistantPostRowProps } from "./types";
import { timeAgo } from "./utils";
import { dateLocale } from "../../../../utils/date";

export function AssistantPostRow({
  post,
  isEditing,
  subjectId,
  invalidateKey,
  onStartEdit,
  onCancelEdit,
  onDelete,
  onTogglePublish,
  onTogglePin,
}: AssistantPostRowProps) {
  const { t } = useTranslation("subjects");
  const [editPost, setEditPost] = useState<PostDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const locale = dateLocale();

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("posts.downloadError")), false);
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
    <div className={`${LIST_ROW_SHELL_CLASSNAME} min-h-64`}>
      <Icon.FileText aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]" />
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-start ${LIST_ROW_PADDING_CLASSNAME}`}>
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
            <Icon.FileText size={19} />
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold text-txt-1 group-hover:text-primary-300">{post.title}</span>
              <span
                className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold ${
                  post.isPublished
                    ? "border-good/25 bg-good/10 text-good"
                    : "border-border-hi bg-transparent text-txt-4"
                }`}
              >
                {post.isPublished ? t("posts.published") : t("posts.draft")}
              </span>
              {/* TODO(ui): swap Star -> Pin/PinOff once @tapizlabs/ui ships them (added to the
                  icon barrel in tapiz-design-system, not yet published past 3.0.25). */}
              {post.pinnedAt && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-signal-400/25 bg-signal-400/8 px-2 py-0.5 text-xs font-semibold text-signal-400">
                  <Icon.Star size={11} />
                  {t("posts.pinned")}
                </span>
              )}
            </div>

            {post.contentPreview && <p className="line-clamp-2 text-sm leading-relaxed text-txt-3">{post.contentPreview}</p>}

            {post.poll && (
              <PostPollBlock postId={post.id} poll={post.poll} canVote={false} className="" />
            )}

            <div className="mt-1 grid grid-cols-2 gap-2 text-xs text-txt-3">
              <span className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                <Icon.Clock size={13} className="text-primary-300" />
                {timeAgo(post.createdAt)}
              </span>
              <span className="flex min-h-11 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                <Icon.FileText size={13} className="text-primary-300" />
                {t("posts.files_other", { count: post.attachmentCount })}
              </span>
              {post.publishAt && new Date(post.publishAt) > new Date() && (
                <span className="col-span-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-signal-400/25 bg-signal-400/8 px-3 py-2 text-xs font-semibold text-signal-400">
                  <Icon.Calendar size={13} />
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
              <div className="mt-1">
                <PostAttachmentList attachments={post.attachments} onDownload={handleDownload} />
              </div>
            )}
          </div>
        </div>

        <div className="relative shrink-0 self-start pl-9 sm:pl-0" onClick={(event) => event.stopPropagation()}>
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
                key: "pin",
                label: post.pinnedAt ? t("posts.unpin") : t("posts.pin"),
                icon: <Icon.Star size={14} />,
                onSelect: onTogglePin,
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

      <DeferredPanel value={isEditing ? editPost : null}>
        {(post, open) => (
          <PostForm
            subjectId={subjectId}
            post={post}
            isOpen={open}
            onDone={handleDone}
            onCancel={handleDone}
            invalidateKey={invalidateKey}
          />
        )}
      </DeferredPanel>
    </div>
  );
}
