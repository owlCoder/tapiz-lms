import type { PostAttachmentDto } from "./PostAttachmentDto";
import type { PollDto } from "./PollOptionDto";

export interface PostSummaryDto {
  id: number;
  title: string;
  contentPreview: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachmentCount: number;
  attachments: PostAttachmentDto[];
  publishAt: Date | null;
  expiresAt: Date | null;
  lockAfter: Date | null;
  notifyOnPublish: boolean;
  publishToAllGroups: boolean;
  /** Set when pinned; drives the pinned-first ordering. */
  pinnedAt: Date | null;
  /** Present only when the post has an attached poll. */
  poll: PollDto | null;
  createdAt: Date;
  updatedAt: Date;
}
