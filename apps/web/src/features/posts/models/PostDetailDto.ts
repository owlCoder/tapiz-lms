import type { PostAttachmentDto } from "./PostAttachmentDto";
import type { PollDto } from "./PollDto";

export interface PostDetailDto {
  id: number;
  title: string;
  content: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachments: PostAttachmentDto[];
  publishAt: string | null;
  expiresAt: string | null;
  lockAfter: string | null;
  notifyOnPublish: boolean;
  publishToAllGroups: boolean;
  poll: PollDto | null;
  createdAt: string;
  updatedAt: string;
}
