import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PostForm } from "./PostForm";
import { PostAttachmentList } from "./PostAttachmentList";
import { ConfirmDialog } from "../../../shared/components/ui/modals/ConfirmDialog";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { Toast } from "../../../shared/components/ui/feedback/Toast";
import { Button } from "../../../shared/components/ui/forms/Button";
import * as Icon from "../../../shared/components/icons";
import { qk } from "../../../shared/queryKeys";
import { postService } from "../services/postService";
import { useToast } from "../../../shared/hooks/useToast";
import { SkeletonPostList } from "../../../shared/components/ui/skeleton/PageSkeletons";

import type { PostDetailDto } from "../models/PostDetailDto";
import type { PostSummaryDto } from "../models/PostSummaryDto";


const PAGE_SIZE = 3;

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min  = Math.floor(diff / 60000);
  if (min < 1)  return "upravo";
  if (min < 60) return `pre ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24)   return `pre ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7)    return `pre ${d} d`;
  return new Date(iso).toLocaleDateString("sr-RS");
}

interface AssistantPostRowProps {
  post: PostSummaryDto;
  isEditing: boolean;
  subjectId: number;
  invalidateKey: unknown[];
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onTogglePublish: () => void;
}

function AssistantPostRow({
  post, isEditing, subjectId, invalidateKey,
  onStartEdit, onCancelEdit, onDelete, onTogglePublish,
}: AssistantPostRowProps) {
  const [editPost, setEditPost]   = useState<PostDetailDto | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const { toast, showToast } = useToast();

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      showToast("Greška pri preuzimanju fajla", false);
    }
  };

  const handleStartEdit = async () => {
    setLoadingEdit(true);
    try {
      const res = await postService.get(post.id);
      setEditPost(res.data);
      onStartEdit();
    } finally {
      setLoadingEdit(false);
    }
  };

  const handleDone = () => {
    setEditPost(null);
    onCancelEdit();
  };

  return (
    <>
    <div
      style={{
        border: "1px solid var(--color-border-hi)",
        background: "var(--color-ink-200)",
      }}
    >
      <div
        className="flex flex-col sm:flex-row sm:items-start gap-3 px-4 py-3"
      >
        {/* Icon + body */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div
            className="p-2 shrink-0 mt-0.5"
            style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.12)" }}
          >
            <Icon.FileText size={14} style={{ color: "var(--color-primary-300)" }} />
          </div>

          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
                {post.title}
              </span>
              <span
                className="text-[10px] font-semibold px-1.5 py-0.5 shrink-0"
                style={post.isPublished
                  ? { background: "rgba(77,214,163,0.1)", color: "var(--color-good)", border: "1px solid rgba(77,214,163,0.25)" }
                  : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
                }
              >
                {post.isPublished ? "Objavljeno" : "Nacrt"}
              </span>
            </div>

            {post.contentPreview && (
              <p className="text-xs line-clamp-2" style={{ color: "var(--color-txt-3)" }}>
                {post.contentPreview}
              </p>
            )}

            <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
              <span>{timeAgo(post.createdAt)}</span>
              {post.attachmentCount > 0 && (
                <span className="flex items-center gap-1">
                  <Icon.FileText size={10} />
                  {post.attachmentCount} {post.attachmentCount === 1 ? "fajl" : "fajlova"}
                </span>
              )}
            </div>

            {post.attachments.length > 0 && (
              <div className="mt-0.5">
                <PostAttachmentList attachments={post.attachments} onDownload={handleDownload} />
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div
          className="flex items-center gap-2 shrink-0 self-start pl-9 sm:pl-0"
          onClick={e => e.stopPropagation()}
        >
          <Button
            variant="secondary"
            size="xs"
            icon={loadingEdit ? undefined : <Icon.Edit size={11} />}
            loading={loadingEdit}
            onClick={handleStartEdit}
          >
            Izmeni
          </Button>
          <Button
            variant={post.isPublished ? "outline-secondary" : "success"}
            size="xs"
            icon={post.isPublished ? <Icon.EyeOff size={11} /> : <Icon.Eye size={11} />}
            onClick={onTogglePublish}
          >
            {post.isPublished ? "Nacrt" : "Objavi"}
          </Button>
          <Button variant="danger" size="xs" icon={<Icon.Trash size={11} />} onClick={onDelete}>Obriši</Button>
        </div>
      </div>

      {isEditing && editPost && (
        <PostForm
          subjectId={subjectId}
          post={editPost}
          onDone={handleDone}
          onCancel={handleDone}
          invalidateKey={invalidateKey}
          inline
        />
      )}
    </div>
    {toast && <Toast message={toast.message} ok={toast.ok} durationMs={toast.durationMs} />}
    </>
  );
}

interface AssistantPostListProps {
  subjectId: number;
}

export function AssistantPostList({ subjectId }: AssistantPostListProps) {
  const qc = useQueryClient();

  const [page, setPage]           = useState(1);
  const [showNew, setShowNew]     = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteId, setDeleteId]   = useState<number | null>(null);

  const invalidateKey = ["posts", "subject", subjectId];

  const { data, isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId, page, PAGE_SIZE),
    queryFn: () => postService.listBySubject(subjectId, page, PAGE_SIZE).then(r => r.data),
    placeholderData: prev => prev,
  });

  const posts      = data?.data      ?? [];
  const total      = data?.total     ?? 0;
  const totalPages = data?.totalPages ?? 1;

  const handlePageChange = (next: number) => {
    setPage(next);
    setEditingId(null);
    setShowNew(false);
    if (next < totalPages) {
      qc.prefetchQuery({
        queryKey: qk.postsBySubject(subjectId, next + 1, PAGE_SIZE),
        queryFn: () => postService.listBySubject(subjectId, next + 1, PAGE_SIZE).then(r => r.data),
        staleTime: 30_000,
      });
    }
  };

  const deleteMutation = useMutation({
    mutationFn: (id: number) => postService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: invalidateKey });
      setDeleteId(null);
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) =>
      postService.update(id, { isPublished }),
    onSuccess: () => qc.invalidateQueries({ queryKey: invalidateKey }),
  });

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
            {total} {total === 1 ? "objava" : total < 5 ? "objave" : "objava"}
          </p>
        </div>
        {!showNew && (
          <Button
            variant="primary"
            icon={<Icon.Plus size={15} />}
            onClick={() => { setShowNew(true); setEditingId(null); }}
          >
            Nova objava
          </Button>
        )}
      </div>

      {/* Inline new post form */}
      {showNew && (
        <PostForm
          subjectId={subjectId}
          post={null}
          onDone={() => { setShowNew(false); qc.invalidateQueries({ queryKey: invalidateKey }); }}
          onCancel={() => setShowNew(false)}
          invalidateKey={invalidateKey}
        />
      )}

      {/* Loading */}
      {isLoading && !data && <SkeletonPostList count={PAGE_SIZE} />}

      {/* Empty state */}
      {!isLoading && posts.length === 0 && !showNew && (
        <div className="py-8 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.FileText size={26} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
            Nema objava. Kreirajte prvu objavu.
          </p>
        </div>
      )}

      {/* Post rows */}
      {posts.length > 0 && (
        <div
          className="flex flex-col gap-2"
          style={{ opacity: isLoading ? 0.6 : 1, transition: "opacity 0.15s" }}
        >
          {posts.map(post => (
            <AssistantPostRow
              key={post.id}
              post={post}
              subjectId={subjectId}
              invalidateKey={invalidateKey}
              isEditing={editingId === post.id}
              onStartEdit={() => { setEditingId(post.id); setShowNew(false); }}
              onCancelEdit={() => setEditingId(null)}
              onDelete={() => setDeleteId(post.id)}
              onTogglePublish={() =>
                togglePublishMutation.mutate({ id: post.id, isPublished: !post.isPublished })
              }
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={total}
          pageSize={PAGE_SIZE}
          onChange={handlePageChange}
        />
      )}

      {/* Delete confirm */}
      {deleteId != null && (
        <ConfirmDialog
          title="Brisanje objave"
          description="Da li ste sigurni? Ova akcija je nepovratna i briše sve priložene fajlove."
          confirmLabel="Obriši"
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          onCancel={() => setDeleteId(null)}
          icon={<Icon.Trash size={16} />}
          danger
        />
      )}

    </div>
  );
}
