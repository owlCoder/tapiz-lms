import type { KeyboardEvent } from "react";
import type { NewsPost } from "../../models/NewsPost";
import { NEWS_TAG_CLASS, getFallbackImageClass, previewSummary } from "../../utils/publicNews";

interface NewsCardProps {
  post: NewsPost & { previewImage: string };
  isSingle: boolean;
  typeLabel: string;
  readMoreLabel: string;
  formatPostDate: (value: string) => string;
  onOpen: (id: number) => void;
}

export function NewsCard({
  post,
  isSingle,
  typeLabel,
  readMoreLabel,
  formatPostDate,
  onOpen,
}: NewsCardProps) {
  const cardClass = isSingle
    ? "md:grid md:grid-cols-[minmax(280px,38%)_1fr]"
    : "";
  const imageClass = isSingle
    ? "h-full min-h-56 md:border-r md:border-b-0"
    : "h-46";

  const openPost = () => onOpen(post.id);
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openPost();
  };

  return (
    <article
      className={`cursor-pointer overflow-hidden border border-border bg-ink-200 transition-all duration-200 hover:-translate-y-1 hover:border-border-hi focus-visible:-translate-y-1 focus-visible:border-border-hi ${cardClass}`}
      onClick={openPost}
      role="button"
      tabIndex={0}
      onKeyDown={onKeyDown}
    >
      {post.previewImage ? (
        <img
          src={post.previewImage}
          alt={post.title}
          className={`block w-full border-b border-border object-cover ${imageClass}`}
          loading="lazy"
        />
      ) : (
        <div
          className={`w-full border-b border-border ${imageClass} ${getFallbackImageClass(post.type)}`}
        />
      )}
      <div className="p-4">
        <div className="flex items-center gap-2 text-xs">
          <span className={NEWS_TAG_CLASS}>{typeLabel}</span>
          <span className="text-txt-4">{formatPostDate(post.publishedAt ?? post.createdAt)}</span>
        </div>
        <h2 className="mt-3 font-display text-[1.2rem] leading-tight text-txt-1">{post.title}</h2>
        <p className="mt-2 text-[0.92rem] leading-[1.45] text-txt-3">{previewSummary(post.summary)}</p>
        <span className="mt-3 inline-block text-[0.84rem] font-semibold text-primary-300">
          {readMoreLabel}
        </span>
      </div>
    </article>
  );
}
