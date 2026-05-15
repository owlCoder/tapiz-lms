import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PostCard } from "./PostCard";
import { PostDetailModal } from "./PostDetailModal";
import { PostEditorModal } from "./PostEditorModal";
import { ConfirmDialog } from "../ui/modals/ConfirmDialog";
import { Pagination } from "../shared/Pagination";
import { Button } from "../ui/forms/Button";
import * as Icon from "../icons";
import { qk } from "../../hooks/queryKeys";
import { postService } from "../../services/postService";
import type { PostDetailDto } from "../../models/posts/PostDetailDto";

const PAGE_SIZE = 10;

interface PostListProps {
  subjectId: number;
  isAssistant: boolean;
}

export function PostList({ subjectId, isAssistant }: PostListProps) {
  const qc = useQueryClient();

  const [page, setPage]                = useState(1);
  const [viewId, setViewId]            = useState<number | null>(null);
  const [editPost, setEditPost]        = useState<PostDetailDto | null | "new">(null);
  const [deleteId, setDeleteId]        = useState<number | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId, page, PAGE_SIZE),
    queryFn: () => postService.listBySubject(subjectId, page, PAGE_SIZE).then(r => r.data),
    placeholderData: prev => prev,
  });

  const posts      = data?.data      ?? [];
  const total      = data?.total     ?? 0;
  const totalPages = data?.totalPages ?? 1;

  // Prefetch next page
  const handlePageChange = (next: number) => {
    setPage(next);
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
      qc.invalidateQueries({ queryKey: ["posts", "subject", subjectId] });
      setDeleteId(null);
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) =>
      postService.update(id, { isPublished }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["posts", "subject", subjectId] }),
  });

  const handleEdit = async (id: number) => {
    const res = await postService.get(id);
    setEditPost(res.data);
  };

  if (isLoading && !data) {
    return (
      <div className="py-8 text-center text-sm" style={{ color: "var(--color-txt-4)" }}>
        Učitavanje objava...
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
            Objave predmeta
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>
            {total} {total === 1 ? "objava" : total < 5 ? "objave" : "objava"}
          </p>
        </div>
        {isAssistant && (
          <Button
            variant="primary"
            size="sm"
            icon={<Icon.Plus size={13} />}
            onClick={() => setEditPost("new")}
          >
            Nova objava
          </Button>
        )}
      </div>

      {/* Empty state */}
      {posts.length === 0 && !isLoading && (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.FileText size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
            {isAssistant ? "Nema objava. Kreirajte prvu objavu." : "Nema objava za ovaj predmet."}
          </p>
        </div>
      )}

      {/* Posts grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3" style={{ opacity: isLoading ? 0.6 : 1, transition: "opacity 0.15s" }}>
        {posts.map(post => (
          <PostCard
            key={post.id}
            post={post}
            isAssistant={isAssistant}
            onView={() => setViewId(post.id)}
            onEdit={() => handleEdit(post.id)}
            onDelete={() => setDeleteId(post.id)}
            onTogglePublish={() =>
              togglePublishMutation.mutate({ id: post.id, isPublished: !post.isPublished })
            }
          />
        ))}
      </div>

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

      {/* Modals */}
      <PostDetailModal postId={viewId} onClose={() => setViewId(null)} />

      {editPost != null && (
        <PostEditorModal
          subjectId={subjectId}
          post={editPost === "new" ? null : editPost}
          onClose={() => setEditPost(null)}
        />
      )}
    </div>
  );
}
