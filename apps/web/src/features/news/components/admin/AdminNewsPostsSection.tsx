import type { NewsPost } from "../../models";
import { NewsPostCard } from "./NewsPostCard";
import { NewsStateMessage } from "../public";
import { AdminSearchInput } from "../../../admin";
import { SectionHeader } from "../../../dashboard";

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
        <div key={idx} className="rounded-lg animate-pulse space-y-3 border border-border/60 bg-ink-200 p-4">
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
      <SectionHeader num="01" title={t("news.postsTitle")} />
      <AdminSearchInput
        value={query}
        onChange={onQueryChange}
        placeholder={t("news.searchPlaceholder")}
        width={576}
      />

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

