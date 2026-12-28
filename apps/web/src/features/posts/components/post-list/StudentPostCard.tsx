import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Button, ChevronDown, ChevronUp, Pin, StatusBadge } from "@stative/ui";
import { postService } from "@stative/sdk/posts";
import { qk } from "../../../../shared/queryKeys";
import { useToast } from "../../../../shared/hooks/useToast";
import { useApiError } from "../../../../shared/hooks/useApiError";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import { dateLocale } from "../../../../utils/date";
import type { PostSummaryDto } from "../../models/PostSummaryDto";
import { LazyPostEditor } from "../LazyPostEditor";
import { PostAttachmentList } from "../PostAttachmentList";
import { PostPollBlock } from "../PostPollBlock";
import { PREVIEW_LIMIT } from "./constants";
import { extractPlainText, parsePostContent } from "./utils";

export function StudentPostCard({ summary }: { summary: PostSummaryDto }) {
  const { t } = useTranslation("subjects");
  const locale = dateLocale();
  const [expanded, setExpanded] = useState(false);
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();
  const storageOff = useFileStorageOff();

  const { data: post } = useQuery({
    queryKey: qk.post(summary.id),
    queryFn: () => postService.get(summary.id).then((response) => response.data),
    staleTime: 5 * 60 * 1000,
  });

  const download = async (attachmentId: number) => {
    try {
      const response = await postService.getDownloadUrl(attachmentId);
      if (response.data?.url) window.open(response.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("posts.downloadError")), false);
    }
  };

  const plainText = post ? extractPlainText(parsePostContent(post.content)) : summary.contentPreview;
  const isLong = plainText.length > PREVIEW_LIMIT;

  return (
    <article className="flex flex-col gap-3 rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow) [contain-intrinsic-size:auto_180px] [content-visibility:auto]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold wrap-break-word text-txt-1">{summary.title}</h3>
          {summary.pinnedAt && <StatusBadge variant="warning" label={t("posts.pinned")} />}
        </div>
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-txt-3">
          {summary.pinnedAt && <Pin size={12} />}
          {new Date(summary.createdAt).toLocaleDateString(locale, { dateStyle: "long" })}
          {summary.updatedAt !== summary.createdAt && ` · ${t("posts.edited", { date: new Date(summary.updatedAt).toLocaleDateString(locale) })}`}
        </p>
      </div>

      {post && (!isLong || expanded) ? (
        <LazyPostEditor content={post.content} onChange={() => {}} readOnly />
      ) : (
        <p className="text-sm leading-relaxed text-txt-2">{plainText.slice(0, PREVIEW_LIMIT)}{isLong && "…"}</p>
      )}
      {post && isLong && (
        <Button type="button" size="sm" variant="ghost" className="self-start" icon={expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />} onClick={() => setExpanded((open) => !open)}>
          {expanded ? t("posts.readLess") : t("posts.readMore")}
        </Button>
      )}

      {summary.poll && <PostPollBlock postId={summary.id} poll={summary.poll} canVote />}

      <PostAttachmentList attachments={post?.attachments ?? summary.attachments} onDownload={(id) => void download(id)} disabled={storageOff} />
    </article>
  );
}
