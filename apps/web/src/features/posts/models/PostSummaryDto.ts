import type { PostAttachmentDto } from "./PostAttachmentDto";
import type { PollDto } from "./PollDto";

export interface PostSummaryDto {
  id: number;
  title: string;
  contentPreview: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachmentCount: number;
  attachments: PostAttachmentDto[];
  publishAt: string | null;
  expiresAt: string | null;
  lockAfter: string | null;
  notifyOnPublish: boolean;
  publishToAllGroups: boolean;
  /** Set when the post is pinned to the top of its subject feed; null otherwise. */
  pinnedAt: string | null;
  poll: PollDto | null;
  createdAt: string;
  updatedAt: string;
}
