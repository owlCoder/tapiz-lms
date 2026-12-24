import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BaseModal } from "@tapizlabs/ui";
import { LazyPostEditor } from "./LazyPostEditor";
import { PostAttachmentList } from "./PostAttachmentList";
import * as Icon from "@tapizlabs/ui";
import { qk } from "../../../shared/queryKeys";
import { postService } from "@tapizlabs/sdk/posts";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { dateLocale } from "../../../utils/date";

interface PostDetailModalProps {
  postId: number | null;
  onClose: () => void;
}

export function PostDetailModal({ postId, onClose }: PostDetailModalProps) {
  const { t } = useTranslation("subjects");
  const locale = dateLocale();
  const { data: post, isLoading } = useQuery({
    queryKey: qk.post(postId ?? 0),
    queryFn: () => postService.get(postId!).then(r => r.data),
    enabled: postId != null,
    staleTime: 5 * 60 * 1000,
  });
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const handleDownload = async (attachmentId: number) => {
    try {
      const res = await postService.getDownloadUrl(attachmentId);
      if (res.data?.url) window.open(res.data.url, "_blank", "noopener");
    } catch (e) {
      showToast(resolveApiError(e, t("posts.downloadError")), false);
    }
  };

  return (
    <>
    <BaseModal
      isOpen={postId != null}
      onClose={onClose}
      title={post?.title ?? "Objava"}
      subtitle={t("posts.preview")}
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
            <span>{new Date(post.createdAt).toLocaleDateString(locale, { dateStyle: "long" })}</span>
            {post.updatedAt !== post.createdAt && (
              <span>({t("posts.edited", { date: new Date(post.updatedAt).toLocaleDateString(locale) })})</span>
            )}
            <span
              className="px-2 py-0.5 text-3xs font-semibold"
              style={post.isPublished
                ? { background: "rgba(77,214,163,0.1)", color: "var(--color-good)", border: "1px solid rgba(77,214,163,0.25)" }
                : { background: "transparent", color: "var(--color-txt-4)", border: "1px solid var(--color-border-hi)" }
              }
            >
              {post.isPublished ? "Objavljeno" : "Nacrt"}
            </span>
          </div>

          {/* Content - TipTap read-only */}
          <LazyPostEditor content={post.content} onChange={() => {}} readOnly />

          {/* Attachments */}
          {post.attachments.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold" style={{ color: "var(--color-txt-4)" }}>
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
    </>
  );
}

