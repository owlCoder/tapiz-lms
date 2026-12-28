import { Button, ConfirmDialog, EmptyState, Megaphone, Pin, Plus, StatusBadge, Trash } from "@stative/ui";
import { useTranslation } from "react-i18next";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { FileStorageNotice } from "../../../shared/components/shared/FileStorageNotice";
import { ListDetail } from "../../../shared/components/ui/ListDetail";
import { ScreenTitle } from "../../../shared/components/ui/ScreenTitle";
import { SelectList } from "../../../shared/components/ui/SelectList";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { timeAgo } from "../../../utils/date";
import { SubjectStorageUsageBar } from "../../subjects";
import { AssistantPostDetail, PAGE_SIZE, useAssistantPostListManager } from "./assistant-post-list";
import { PostForm } from "./post-form";

interface AssistantPostListProps {
  subjectId: number;
  subjectName: string;
}

/** The posts of one subject, newest first with pinned ones on top. */
export function AssistantPostList({ subjectId, subjectName }: AssistantPostListProps) {
  const { t } = useTranslation("subjects");
  const manager = useAssistantPostListManager(subjectId);
  // On a wide screen the first post is open from the start.
  const shown = manager.posts.find((post) => post.id === manager.selectedId) ?? manager.posts[0] ?? null;
  const add = <Button variant="primary" icon={<Plus size={16} />} onClick={manager.openNew}>{t("posts.new")}</Button>;

  return (
    <>
      <ScreenTitle
        title={t("postsPage.title")}
        subtitle={manager.listPending ? subjectName : `${subjectName} · ${t("posts.count", { count: manager.total })}`}
      >
        {add}
      </ScreenTitle>

      <FileStorageNotice />

      {manager.listPending ? (
        <PageLoadingState />
      ) : manager.total === 0 || !shown ? (
        <EmptyState size="large" icon={<Megaphone />} title={t("posts.emptyAssistantTitle")} description={t("posts.emptyAssistantBody")} action={add} />
      ) : (
        <ListDetail
          chosen={manager.selectedId !== null}
          list={(
            <SelectList
              items={manager.posts.map((post) => ({
                id: post.id,
                title: post.title,
                meta: [timeAgo(post.createdAt), post.attachmentCount > 0 ? t("posts.files", { count: post.attachmentCount }) : null].filter(Boolean).join(" · "),
                badge: !post.isPublished
                  ? <StatusBadge variant="default" label={t("posts.draft")} />
                  : post.pinnedAt ? <Pin size={14} aria-label={t("posts.pinned")} /> : undefined,
              }))}
              selectedId={shown.id}
              onSelect={manager.setSelectedId}
              footer={manager.totalPages > 1
                ? <Pagination page={manager.page} totalPages={manager.totalPages} totalItems={manager.total} pageSize={PAGE_SIZE} onChange={manager.onPageChange} />
                : undefined}
            />
          )}
          detail={(
            <AssistantPostDetail
              key={shown.id}
              post={shown}
              opening={manager.openingId === shown.id}
              onBack={() => manager.setSelectedId(null)}
              onEdit={() => void manager.openEditor(shown.id)}
              onDelete={() => manager.setDeleteId(shown.id)}
              onTogglePublish={() => manager.onTogglePublish(shown.id, !shown.isPublished)}
              onTogglePin={() => manager.onTogglePin(shown.id, !shown.pinnedAt)}
            />
          )}
        />
      )}

      <SubjectStorageUsageBar subjectId={subjectId} />

      {manager.editing !== null && (
        <PostForm
          subjectId={subjectId}
          subjectName={subjectName}
          post={manager.editing === "new" ? null : manager.editing}
          onDone={manager.saved}
          onCancel={manager.closeEditor}
          invalidateKey={manager.invalidateKey}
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
          icon={<Trash size={16} />}
          danger
        />
      )}
    </>
  );
}
