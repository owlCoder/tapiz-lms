import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PostCard } from "./PostCard";
import { PostDetailModal } from "./PostDetailModal";
import { PostEditorModal } from "./PostEditorModal";
import { Button } from "../ui/forms/Button";
import * as Icon from "../icons";
import { qk } from "../../hooks/queryKeys";
import { postService } from "../../services/postService";
import type { PostDetailDto } from "../../models/posts/PostDetailDto";

interface PostListProps {
  subjectId: number;
  isAssistant: boolean;
}

export function PostList({ subjectId, isAssistant }: PostListProps) {
  const qc = useQueryClient();

  const [viewId, setViewId]           = useState<number | null>(null);
  const [editPost, setEditPost]       = useState<PostDetailDto | null | "new">(null);
  const [deleteId, setDeleteId]       = useState<number | null>(null);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: qk.postsBySubject(subjectId),
    queryFn: () => postService.listBySubject(subjectId).then(r => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => postService.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.postsBySubject(subjectId) });
      setDeleteId(null);
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: ({ id, isPublished }: { id: number; isPublished: boolean }) =>
      postService.update(id, { isPublished }),
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.postsBySubject(subjectId) }),
  });

  const handleEdit = async (id: number) => {
    const res = await postService.get(id);
    setEditPost(res.data);
  };

  if (isLoading) {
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
            {posts.length} {posts.length === 1 ? "objava" : posts.length < 5 ? "objave" : "objava"}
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
      {posts.length === 0 && (
        <div
          className="py-10 text-center"
          style={{ border: "1px dashed var(--color-border-hi)" }}
        >
          <Icon.FileText size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
            {isAssistant ? "Nema objava. Kreirajte prvu objavu." : "Nema objava za ovaj predmet."}
          </p>
        </div>
      )}

      {/* Posts grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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

      {/* Delete confirm */}
      {deleteId != null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(5,6,8,0.75)", backdropFilter: "blur(2px)" }}
        >
          <div
            className="w-full max-w-sm p-6 space-y-4"
            style={{
              background: "var(--color-ink-200)",
              border: "1px solid var(--color-border-hi)",
              borderTop: "2px solid var(--color-danger, #f87171)",
            }}
          >
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              Brisanje objave
            </p>
            <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>
              Da li ste sigurni? Ova akcija je nepovratna i briše i priložene fajlove.
            </p>
            <div className="flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDeleteId(null)}>
                Odustani
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteId)}
              >
                Obriši
              </Button>
            </div>
          </div>
        </div>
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
