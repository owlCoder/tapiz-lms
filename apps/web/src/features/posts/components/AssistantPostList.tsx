import { useTranslation } from "react-i18next";
import { PostForm } from "./post-form";
import { ConfirmDialog } from "@tapizlabs/ui";
import { DeferredPanel } from "../../../shared/components/overlays/DeferredPanel";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SkeletonPostList } from "../../../shared/components/ui/skeleton/page-skeletons";
import * as Icon from "@tapizlabs/ui";
import { SubjectStorageUsageBar } from "../../subjects";
import {
  AssistantPostRow,
  PAGE_SIZE,
  PostsHeader,
  type AssistantPostListProps,
  useAssistantPostListManager,
} from "./assistant-post-list";
import { PostsEmptyState } from "./post-list/PostsEmptyState";

export function AssistantPostList({ subjectId }: AssistantPostListProps) {
  const { t } = useTranslation("subjects");
  const manager = useAssistantPostListManager({ subjectId });

  return (
    <div className="flex flex-col gap-4">
      <PostsHeader
        total={manager.total}
        showNew={manager.showNew}
        onShowNew={() => {
          manager.setShowNew(true);
          manager.setEditingId(null);
        }}
      />

      <SubjectStorageUsageBar subjectId={subjectId} />

      <DeferredPanel value={manager.showNew || null}>
        {(_value, open) => (
          <PostForm
            subjectId={subjectId}
            post={null}
            isOpen={open}
            onDone={manager.onCreateDone}
            onCancel={() => manager.setShowNew(false)}
            invalidateKey={manager.invalidateKey}
          />
        )}
      </DeferredPanel>

      {manager.listPending && <SkeletonPostList count={PAGE_SIZE} />}
      {!manager.isLoading && manager.posts.length === 0 && <PostsEmptyState isAssistant />}

      {manager.posts.length > 0 && (
        <div
          className={`grid grid-cols-1 gap-3 transition-opacity duration-150 lg:grid-cols-2 ${
            manager.isLoading ? "opacity-60" : "opacity-100"
          }`}
        >
          {manager.posts.map((post) => (
            <AssistantPostRow
              key={post.id}
              post={post}
              subjectId={subjectId}
              invalidateKey={manager.invalidateKey}
              isEditing={manager.editingId === post.id}
              onStartEdit={() => {
                manager.setEditingId(post.id);
                manager.setShowNew(false);
              }}
              onCancelEdit={() => manager.setEditingId(null)}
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
    </div>
  );
}

