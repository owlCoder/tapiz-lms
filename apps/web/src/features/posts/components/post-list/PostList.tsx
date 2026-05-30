import { useTranslation } from "react-i18next";
import * as Icon from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { ConfirmDialog } from "../../../../shared/components/ui/modals/ConfirmDialog";
import { Pagination } from "../../../../shared/components/shared/Pagination";
import { SkeletonPostList } from "../../../../shared/components/ui/skeleton/page-skeletons";
import { PostCard } from "../post-card";
import { PostDetailModal } from "../PostDetailModal";
import { PostEditorModal } from "../post-editor-modal";
import { PAGE_SIZE } from "./constants";
import { PostsEmptyState } from "./PostsEmptyState";
import { StudentPostCard } from "./StudentPostCard";
import type { PostListProps } from "./types";
import { usePostListManager } from "./usePostListManager";

export function PostList({ subjectId, isAssistant }: PostListProps) {
  const { t } = useTranslation("subjects");
  const manager = usePostListManager({ subjectId });

  if (manager.hasInitialLoading) {
    return <SkeletonPostList count={3} />;
  }

  return (
    <div
      className={`flex flex-col gap-3 transition-opacity duration-150 ${
        manager.isLoading ? "opacity-60" : "opacity-100"
      }`}
    >
      {isAssistant && (
        <div className="flex items-center justify-end">
          <Button variant="primary" icon={<Icon.Plus size={15} />} onClick={() => manager.setEditPost("new")}>
            {t("posts.new")}
          </Button>
        </div>
      )}

      {manager.posts.length === 0 && !manager.isLoading && <PostsEmptyState isAssistant={isAssistant} />}

      {!isAssistant &&
        manager.posts.map((post) => (
          <StudentPostCard key={post.id} postId={post.id} />
        ))}

      {isAssistant && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {manager.posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isAssistant
              onView={() => manager.setViewId(post.id)}
              onEdit={() => manager.onEdit(post.id)}
              onDelete={() => manager.setDeleteId(post.id)}
              onTogglePublish={() => manager.onTogglePublish(post.id, !post.isPublished)}
            />
          ))}
        </div>
      )}

      {manager.totalPages > 1 && (
        <Pagination
          page={manager.page}
          totalPages={manager.totalPages}
          totalItems={manager.total}
          pageSize={PAGE_SIZE}
          onChange={manager.onPageChange}
        />
      )}

      {manager.deleteId != null && (
        <ConfirmDialog
          title={t("posts.deleteTitle")}
          description={t("posts.deleteDesc")}
          confirmLabel={t("posts.delete")}
          loading={manager.deletePending}
          onConfirm={manager.onDeleteConfirm}
          onCancel={() => manager.setDeleteId(null)}
          icon={<Icon.Trash size={16} />}
          danger
        />
      )}

      <PostDetailModal postId={manager.viewId} onClose={() => manager.setViewId(null)} />

      {manager.editPost != null && (
        <PostEditorModal
          subjectId={subjectId}
          post={manager.editPost === "new" ? null : manager.editPost}
          onClose={() => manager.setEditPost(null)}
        />
      )}
    </div>
  );
}
