import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import type { PostSummaryDto } from "../../models/PostSummaryDto";
import { timeAgo } from "./utils";

interface PostCardHeaderProps {
  post: PostSummaryDto;
}

export function PostCardHeader({ post }: PostCardHeaderProps) {
  const { t, i18n } = useTranslation("subjects");
  const locale = i18n.language === "sr" ? "sr-Latn-RS" : i18n.language === "sr-Cyrl" ? "sr-Cyrl-RS" : i18n.language;

  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 shrink-0 border border-[rgba(94,231,255,0.12)] bg-[rgba(94,231,255,0.08)] p-2">
        <Icon.FileText size={14} className="text-[var(--color-primary-300)]" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-[var(--color-txt-1)]">{post.title}</p>
          <span
            className={`shrink-0 border px-1.5 py-0.5 text-[10px] font-semibold ${
              post.isPublished
                ? "border-[rgba(77,214,163,0.25)] bg-[rgba(77,214,163,0.1)] text-[var(--color-good)]"
                : "border-[var(--color-border-hi)] bg-transparent text-[var(--color-txt-4)]"
            }`}
          >
            {post.isPublished ? t("posts.published") : t("posts.draft")}
          </span>
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-txt-4)]">
          <span>{timeAgo(post.createdAt)}</span>
          {post.attachmentCount > 0 && (
            <span className="flex items-center gap-1">
              <Icon.FileText size={10} />
              {t("posts.files_other", { count: post.attachmentCount })}
            </span>
          )}
          {post.publishAt && new Date(post.publishAt) > new Date() && (
            <span className="inline-flex items-center gap-1 font-mono text-[9px] tracking-[.12em] uppercase px-1.5 py-0.5 bg-signal-400/15 text-signal-400 border border-signal-400/30">
              {t("posts.scheduled")} &middot;{" "}
              {new Date(post.publishAt).toLocaleString(locale, { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
