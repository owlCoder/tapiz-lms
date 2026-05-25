import type { NewsPost } from "../../models/NewsPost";
import { renderMarkdownToHtml } from "../../utils/markdown";
import { NEWS_TAG_CLASS } from "../../utils/publicNews";

interface NewsDetailProps {
  post: NewsPost;
  typeLabel: string;
  formatPostDate: (value: string) => string;
}

export function NewsDetail({ post, typeLabel, formatPostDate }: NewsDetailProps) {
  return (
    <article className="w-full animate-fade-in-up border border-border-hi bg-ink-200 p-[1.1rem]">
      <div className="flex items-center gap-2">
        <span className={NEWS_TAG_CLASS}>{typeLabel}</span>
        <span className="text-xs text-txt-4">{formatPostDate(post.publishedAt ?? post.createdAt)}</span>
      </div>
      <h2 className="mt-3 text-2xl font-display font-bold text-txt-1">{post.title}</h2>
      <p className="mt-2 text-sm text-txt-3">{post.summary}</p>
      <div
        className="news-markdown-preview mt-5"
        dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(post.contentMarkdown) }}
      />
    </article>
  );
}
