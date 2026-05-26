import { PostAttachmentList } from "../PostAttachmentList";
import type { PostSummaryDto } from "../../models/PostSummaryDto";

interface PostCardContentProps {
  post: PostSummaryDto;
  onDownload: (attachmentId: number) => Promise<void>;
}

export function PostCardContent({ post, onDownload }: PostCardContentProps) {
  return (
    <>
      {post.contentPreview && (
        <p className="line-clamp-3 pl-9 text-xs leading-relaxed text-[var(--color-txt-3)]">
          {post.contentPreview}
        </p>
      )}

      {post.attachments.length > 0 && (
        <div className="pl-9">
          <PostAttachmentList attachments={post.attachments} onDownload={onDownload} />
        </div>
      )}
    </>
  );
}

