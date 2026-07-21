import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import * as Icon from "@tapizlabs/ui";
import { qk } from "../../../../shared/queryKeys";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { SkeletonPostList } from "../../../../shared/components/ui/skeleton/page-skeletons";
import { postService } from "@tapizlabs/sdk/posts";
import { PostAttachmentList } from "../PostAttachmentList";
import { PostEditor } from "../PostEditor";
import { PREVIEW_LIMIT } from "./constants";
import { extractPlainText, parsePostContent } from "./utils";
import { dateLocale } from "../../../../utils/date";

interface StudentPostCardProps {
  postId: number;
}

export function StudentPostCard({ postId }: StudentPostCardProps) {
  const { t } = useTranslation("subjects");
  const locale = dateLocale();
  const [expanded, setExpanded] = useState(false);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: post, isLoading } = useQuery({
    queryKey: qk.post(postId),
    queryFn: () => postService.get(postId).then((response) => response.data),
    staleTime: 5 * 60 * 1000,
  });

  const handleDownload = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("posts.downloadError")), false);
    }
  };

  if (isLoading) return <SkeletonPostList count={1} />;
  if (!post) return null;

  const parsedContent = parsePostContent(post.content);
  const plainText = extractPlainText(parsedContent);
  const isLong = plainText.length > PREVIEW_LIMIT;
  const showFull = !isLong || expanded;

  return (
    <article className="flex flex-col rounded-2xl border border-border/60 bg-ink-200/90 shadow-sm transition-[border-color,box-shadow,transform] duration-200 [animation:var(--animate-fade-in-up)] [contain-intrinsic-size:auto_180px] [content-visibility:auto] hover:-translate-y-0.5 hover:border-primary-300/25 hover:shadow-md">
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8">
            <Icon.FileText size={16} className="text-primary-300" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-txt-1">{post.title}</p>
            <p className="mt-0.5 text-xs text-txt-4">
              {new Date(post.createdAt).toLocaleDateString(locale, { dateStyle: "long" })}
              {post.updatedAt !== post.createdAt && (
                <span> · {t("posts.edited", { date: new Date(post.updatedAt).toLocaleDateString(locale) })}</span>
              )}
            </p>
          </div>
        </div>

        <div className="pl-0 sm:pl-13">
          {showFull ? (
            <PostEditor content={post.content} onChange={() => {}} readOnly />
          ) : (
            <p className="text-sm leading-relaxed text-txt-2">
              {plainText.slice(0, PREVIEW_LIMIT)}
              <span className="text-txt-4">…</span>
            </p>
          )}
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="mt-1 bg-transparent p-0 text-xs font-medium text-primary-300 transition-opacity duration-150 hover:opacity-80"
            >
              {expanded ? t("posts.readLess") : t("posts.readMore")}
            </button>
          )}
        </div>

        {post.attachments.length > 0 && (
          <div className="flex flex-col gap-1.5 pl-0 sm:pl-13">
            <p className="text-xs font-semibold text-txt-4">
              {t("posts.attachments", { count: post.attachments.length })}
            </p>
            <PostAttachmentList attachments={post.attachments} onDownload={handleDownload} />
          </div>
        )}
      </div>
    </article>
  );
}
