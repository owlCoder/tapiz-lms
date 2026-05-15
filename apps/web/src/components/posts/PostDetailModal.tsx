import { useQuery } from "@tanstack/react-query";
import { BaseModal } from "../ui/modals/BaseModal";
import { PostEditor } from "./PostEditor";
import { PostAttachmentList } from "./PostAttachmentList";
import * as Icon from "../icons";
import { qk } from "../../hooks/queryKeys";
import { postService } from "../../services/postService";

interface PostDetailModalProps {
  postId: number | null;
  onClose: () => void;
}

export function PostDetailModal({ postId, onClose }: PostDetailModalProps) {
  const { data: post, isLoading } = useQuery({
    queryKey: qk.post(postId ?? 0),
    queryFn: () => postService.get(postId!).then(r => r.data),
    enabled: postId != null,
  });

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      // The backend redirects to the short-lived OneDrive URL;
      // axios follows it and lands on the binary — we instead open it in a new tab.
      const url = res.request?.responseURL ?? res.config?.url;
      if (url) window.open(url, "_blank", "noopener");
    } catch {
      // Silently ignore — download URL errors are non-critical
    }
  };

  return (
    <BaseModal
      isOpen={postId != null}
      onClose={onClose}
      title={post?.title ?? "Objava"}
      subtitle="PREGLED OBJAVE"
      icon={<Icon.FileText size={18} />}
      size="xl"
      xShown
    >
      {isLoading && (
        <div className="py-8 text-center text-sm" style={{ color: "var(--color-txt-4)" }}>
          Učitavanje...
        </div>
      )}

      {post && (
        <div className="flex flex-col gap-4">
          {/* Metadata */}
          <div className="flex items-center gap-3 text-xs" style={{ color: "var(--color-txt-4)" }}>
            <span>{new Date(post.createdAt).toLocaleDateString("sr-RS", { dateStyle: "long" })}</span>
            {post.updatedAt !== post.createdAt && (
              <span>(izmenjeno {new Date(post.updatedAt).toLocaleDateString("sr-RS")})</span>
            )}
            <span
              className="px-2 py-0.5 text-[10px] font-semibold"
              style={post.isPublished
                ? { background: "rgba(77,214,163,0.1)", color: "var(--color-good)", border: "1px solid rgba(77,214,163,0.25)" }
                : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
              }
            >
              {post.isPublished ? "Objavljeno" : "Nacrt"}
            </span>
          </div>

          {/* Content — TipTap read-only */}
          <PostEditor content={post.content} onChange={() => {}} readOnly />

          {/* Attachments */}
          {post.attachments.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-4)" }}>
                Priloženi fajlovi ({post.attachments.length})
              </p>
              <PostAttachmentList
                attachments={post.attachments}
                onDownload={handleDownload}
              />
            </div>
          )}
        </div>
      )}
    </BaseModal>
  );
}
