import * as Icon from "../../../../shared/components/icons";
import type { NewsPost } from "../../models";
import { NewsPostCard } from "./NewsPostCard";
import { NewsStateMessage } from "../public";

interface AdminNewsPostsSectionProps {
  t: (key: string) => string;
  query: string;
  onQueryChange: (value: string) => void;
  loading: boolean;
  posts: NewsPost[];
  filteredPosts: NewsPost[];
  onEdit: (post: NewsPost) => void;
  onTogglePublish: (id: number, next: boolean) => void;
  onDelete: (id: number) => void;
}

function AdminNewsPostsSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 4 }).map((_, idx) => (
        <div key={idx} className="animate-pulse space-y-3 border border-border bg-ink-200 p-4">
          <div className="h-5 w-56 bg-ink-300" />
          <div className="h-4 w-40 bg-ink-300" />
          <div className="h-4 w-[80%] bg-ink-300" />
        </div>
      ))}
    </div>
  );
}

export function AdminNewsPostsSection({
  t,
  query,
  onQueryChange,
  loading,
  posts,
  filteredPosts,
  onEdit,
  onTogglePublish,
  onDelete,
}: AdminNewsPostsSectionProps) {
  return (
    <div className="space-y-3">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-txt-1">
        <Icon.FileText size={14} />
        {t("news.postsTitle")}
      </h2>
      <div className="relative max-w-xl">
        <Icon.Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-4" />
        <input
          className="input-field pl-9"
          placeholder={t("news.searchPlaceholder")}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </div>

      {loading && <AdminNewsPostsSkeleton />}
      {!loading && posts.length === 0 && <NewsStateMessage message={t("news.empty")} />}
      {!loading && posts.length > 0 && filteredPosts.length === 0 && (
        <NewsStateMessage message={t("news.noResults")} />
      )}
      {!loading &&
        filteredPosts.map((post) => (
          <NewsPostCard
            key={post.id}
            post={post}
            onEdit={onEdit}
            onTogglePublish={onTogglePublish}
            onDelete={onDelete}
            t={t}
          />
        ))}
    </div>
  );
}
