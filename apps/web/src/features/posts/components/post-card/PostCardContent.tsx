import { PostAttachmentList } from "../PostAttachmentList";
import { PostPollBlock } from "./PostPollBlock";
import type { PostSummaryDto } from "../../models/PostSummaryDto";

interface PostCardContentProps {
  post: PostSummaryDto;
  isAssistant: boolean;
  onDownload: (attachmentId: number) => Promise<void>;
}

export function PostCardContent({ post, isAssistant, onDownload }: PostCardContentProps) {
  return (
    <>
      {post.contentPreview && (
        <p className="line-clamp-3 pl-9 text-xs leading-relaxed text-txt-3">
          {post.contentPreview}
        </p>
      )}

      {post.poll && (
        <PostPollBlock postId={post.id} poll={post.poll} canVote={!isAssistant} />
      )}

      {post.attachments.length > 0 && (
        <div className="pl-9">
          <PostAttachmentList attachments={post.attachments} onDownload={onDownload} />
        </div>
      )}
    </>
  );
}

