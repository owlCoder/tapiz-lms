import type { PostAttachmentDto } from "./PostAttachmentDto";
import type { PollDto } from "./PollOptionDto";

export interface PostDetailDto {
  id: number;
  title: string;
  content: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachments: PostAttachmentDto[];
  publishAt: Date | null;
  expiresAt: Date | null;
  lockAfter: Date | null;
  notifyOnPublish: boolean;
  publishToAllGroups: boolean;
  /** Present only when the post has an attached poll. */
  poll: PollDto | null;
  createdAt: Date;
  updatedAt: Date;
}
