import { useTranslation } from "react-i18next";
import * as Icon from "@tapizlabs/ui";
import type { PostSummaryDto } from "../../models/PostSummaryDto";
import { timeAgo } from "./utils";
import { dateLocale } from "../../../../utils/date";

interface PostCardHeaderProps {
  post: PostSummaryDto;
}

export function PostCardHeader({ post }: PostCardHeaderProps) {
  const { t } = useTranslation("subjects");
  const locale = dateLocale();

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0 rounded-md border border-primary-300/12 bg-primary-300/8 p-2">
        <Icon.FileText size={14} className="text-primary-300" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-txt-1">{post.title}</p>
          <span
            className={`shrink-0 rounded-md border px-1.5 py-0.5 text-3xs font-semibold ${
              post.isPublished
                ? "border-good/25 bg-good/10 text-good"
                : "border-border-hi bg-transparent text-txt-4"
            }`}
          >
            {post.isPublished ? t("posts.published") : t("posts.draft")}
          </span>
          {/* TODO(ui): swap Star -> Pin once @tapizlabs/ui ships it (barrel updated, unpublished). */}
          {post.pinnedAt && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-signal-400/25 bg-signal-400/8 px-1.5 py-0.5 text-3xs font-semibold text-signal-400">
              <Icon.Star size={10} />
              {t("posts.pinned")}
            </span>
          )}
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-2xs text-txt-4">
          <span>{timeAgo(post.createdAt)}</span>
          {post.attachmentCount > 0 && (
            <span className="flex items-center gap-1">
              <Icon.FileText size={10} />
              {t("posts.files_other", { count: post.attachmentCount })}
            </span>
          )}
          {post.publishAt && new Date(post.publishAt) > new Date() && (
            <span className="inline-flex items-center gap-1 rounded-md text-2xs font-semibold px-1.5 py-0.5 bg-signal-400/15 text-signal-400 border border-signal-400/30">
              {t("posts.scheduled")} &middot;{" "}
              {new Date(post.publishAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

