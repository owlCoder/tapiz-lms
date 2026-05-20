import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PostEditor } from "./PostEditor";
import { PostAttachmentList } from "./PostAttachmentList";
import { PostCard } from "./PostCard";
import { PostDetailModal } from "./PostDetailModal";
import { PostEditorModal } from "./PostEditorModal";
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

const PAGE_SIZE = 10;

interface PostListProps {
  subjectId: number;
  isAssistant: boolean;
}

const PREVIEW_LIMIT = 250;

function extractPlainText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!content || typeof content !== "object") return "";
  const node = content as { text?: string; content?: unknown[] };
  if (node.text) return node.text;
  if (Array.isArray(node.content)) return node.content.map(extractPlainText).join("");
  return "";
}

// -- Student full post card ----------------------------------------------------
function StudentPostCard({ postId }: { postId: number }) {
  const { t } = useTranslation("subjects");
  const [expanded, setExpanded] = useState(false);
  const { toast, showToast } = useToast();

  const { data: post, isLoading } = useQuery({
    queryKey: qk.post(postId),
    queryFn: () => postService.get(postId).then(r => r.data),
  });

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch {
      showToast(t("posts.downloadError"), false);
    }
  };

  if (isLoading) {
    return <SkeletonPostList count={1} />;
  }
  if (!post) return null;

  const parsedContent = (() => { try { return JSON.parse(post.content); } catch { return post.content; } })();
  const plainText = extractPlainText(parsedContent);
  const isLong = plainText.length > PREVIEW_LIMIT;
  const showFull = !isLong || expanded;

  return (
    <>
    <div
      className="flex flex-col"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border-hi)",
        animation: "var(--animate-fade-in-up)",
      }}
    >
      <div style={{ height: 2, background: "rgba(94,231,255,0.25)" }} />
      <div className="flex flex-col gap-3 p-4">
        {/* Title + meta */}
        <div className="flex items-start gap-3">
          <div
            className="p-2 shrink-0 mt-0.5"
            style={{ background: "rgba(94,231,255,0.08)", border: "1px solid rgba(94,231,255,0.12)" }}
          >
            <Icon.FileText size={14} style={{ color: "var(--color-primary-300)" }} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm" style={{ color: "var(--color-txt-1)" }}>
              {post.title}
            </p>
            <p className="text-[11px] mt-0.5" style={{ color: "var(--color-txt-4)" }}>
              {new Date(post.createdAt).toLocaleDateString("sr-RS", { dateStyle: "long" })}
              {post.updatedAt !== post.createdAt && (
                <span> · izmenjeno {new Date(post.updatedAt).toLocaleDateString("sr-RS")}</span>
              )}
            </p>
          </div>
        </div>

        {/* Content */}
        <div style={{ paddingLeft: "2.25rem" }}>
          {showFull ? (
            <PostEditor content={post.content} onChange={() => {}} readOnly />
          ) : (
            <p className="text-sm" style={{ color: "var(--color-txt-2)", lineHeight: 1.6 }}>
              {plainText.slice(0, PREVIEW_LIMIT)}
              <span style={{ color: "var(--color-txt-4)" }}>…</span>
            </p>
          )}
          {isLong && (
            <button
              onClick={() => setExpanded(prev => !prev)}
              className="mt-1 text-xs font-medium"
              style={{ color: "var(--color-primary-300)", background: "none", border: "none", cursor: "pointer", padding: 0 }}
            >
              {expanded ? t("posts.readLess") : t("posts.readMore")}
            </button>
          )}
        </div>

        {/* Attachments */}
        {post.attachments.length > 0 && (
          <div className="flex flex-col gap-1.5" style={{ paddingLeft: "2.25rem" }}>
            <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
              {t("posts.attachments", { count: post.attachments.length })}
            </p>
            <PostAttachmentList attachments={post.attachments} onDownload={handleDownload} />
          </div>
        )}
      </div>
    </div>
    {toast && <Toast message={toast.message} ok={toast.ok} durationMs={toast.durationMs} />}
    </>
  );
}

// -- Main component ------------------------------------------------------------
export function PostList({ subjectId, isAssistant }: PostListProps) {
  const { t } = useTranslation("subjects");
  const qc = useQueryClient();

  const [page, setPage]         = useState(1);
  const [viewId, setViewId]     = useState<number | null>(null);
  const [editPost, setEditPost] = useState<PostDetailDto | null | "new">(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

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
    return <SkeletonPostList count={3} />;
  }

  const emptyMsg = isAssistant ? t("posts.emptyAssistant") : t("posts.emptyStudent");

  return (
    <div className="flex flex-col gap-3" style={{ opacity: isLoading ? 0.6 : 1, transition: "opacity 0.15s" }}>

      {/* Assistant header */}
      {isAssistant && (
        <div className="flex items-center justify-end">
          <Button variant="primary" icon={<Icon.Plus size={15} />} onClick={() => setEditPost("new")}>
            {t("posts.new")}
          </Button>
        </div>
      )}

      {/* Empty */}
      {posts.length === 0 && !isLoading && (
        <div className="py-10 text-center" style={{ border: "1px dashed var(--color-border-hi)" }}>
          <Icon.FileText size={28} style={{ color: "var(--color-txt-4)", margin: "0 auto 8px" }} />
          <p className="text-sm" style={{ color: "var(--color-txt-3)" }}>{emptyMsg}</p>
        </div>
      )}

      {/* Student — full post cards */}
      {!isAssistant && posts.map(post => (
        <StudentPostCard key={post.id} postId={post.id} />
      ))}

      {/* Assistant — summary cards with actions */}
      {isAssistant && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              isAssistant
              onView={() => setViewId(post.id)}
              onEdit={() => handleEdit(post.id)}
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
        <Pagination page={page} totalPages={totalPages} totalItems={total} pageSize={PAGE_SIZE} onChange={handlePageChange} />
      )}

      {/* Delete confirm */}
      {deleteId != null && (
        <ConfirmDialog
          title={t("posts.deleteTitle")}
          description={t("posts.deleteDesc")}
          confirmLabel={t("posts.delete")}
          loading={deleteMutation.isPending}
          onConfirm={() => deleteMutation.mutate(deleteId)}
          onCancel={() => setDeleteId(null)}
          icon={<Icon.Trash size={16} />}
          danger
        />
      )}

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
