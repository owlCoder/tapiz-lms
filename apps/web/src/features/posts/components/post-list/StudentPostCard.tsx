import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import * as Icon from "@tapizlabs/ui";
import { qk } from "../../../../shared/queryKeys";
import { useToast } from "../../../../shared/hooks/useToast";
import { SkeletonPostList } from "../../../../shared/components/ui/skeleton/page-skeletons";
import { postService } from "@tapizlabs/sdk/posts";
import { PostAttachmentList } from "../PostAttachmentList";
import { PostEditor } from "../PostEditor";
import { PREVIEW_LIMIT } from "./constants";
import { extractPlainText, parsePostContent } from "./utils";

interface StudentPostCardProps {
  postId: number;
}

export function StudentPostCard({ postId }: StudentPostCardProps) {
  const { t, i18n } = useTranslation("subjects");
  const locale = i18n.language === "sr" ? "sr-Latn-RS" : i18n.language === "sr-Cyrl" ? "sr-Cyrl-RS" : i18n.language;
  const [expanded, setExpanded] = useState(false);
  const { showToast } = useToast();

  const { data: post, isLoading } = useQuery({
    queryKey: qk.post(postId),
    queryFn: () => postService.get(postId).then((response) => response.data),
    staleTime: 5 * 60 * 1000,
  });

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch {
      showToast(t("posts.downloadError"), false);
    }
  };

  if (isLoading) return <SkeletonPostList count={1} />;
  if (!post) return null;

  const parsedContent = parsePostContent(post.content);
  const plainText = extractPlainText(parsedContent);
  const isLong = plainText.length > PREVIEW_LIMIT;
  const showFull = !isLong || expanded;

  return (
    <div className="flex flex-col border border-[var(--color-border-hi)] bg-[var(--color-ink-200)] [animation:var(--animate-fade-in-up)]">
      <div className="h-0.5 bg-[rgba(94,231,255,0.25)]" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 shrink-0 border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.08)] p-2">
            <Icon.FileText size={14} className="text-[var(--color-primary-300)]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--color-txt-1)]">{post.title}</p>
            <p className="mt-0.5 text-[11px] text-[var(--color-txt-4)]">
              {new Date(post.createdAt).toLocaleDateString(locale, { dateStyle: "long" })}
              {post.updatedAt !== post.createdAt && (
                <span> · {t("posts.edited", { date: new Date(post.updatedAt).toLocaleDateString(locale) })}</span>
              )}
            </p>
          </div>
        </div>

        <div className="pl-9">
          {showFull ? (
            <PostEditor content={post.content} onChange={() => {}} readOnly />
          ) : (
            <p className="text-sm leading-relaxed text-[var(--color-txt-2)]">
              {plainText.slice(0, PREVIEW_LIMIT)}
              <span className="text-[var(--color-txt-4)]">…</span>
            </p>
          )}
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-1 bg-transparent p-0 text-xs font-medium text-[var(--color-primary-300)] transition-opacity duration-150 hover:opacity-80"
            >
              {expanded ? t("posts.readLess") : t("posts.readMore")}
            </button>
          )}
        </div>

        {post.attachments.length > 0 && (
          <div className="flex flex-col gap-1.5 pl-9">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-txt-4)]">
              {t("posts.attachments", { count: post.attachments.length })}
            </p>
            <PostAttachmentList attachments={post.attachments} onDownload={handleDownload} />
          </div>
        )}
      </div>
    </div>
  );
}


