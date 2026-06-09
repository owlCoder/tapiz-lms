import type { PostAttachmentDto } from "./PostAttachmentDto";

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
  createdAt: string;
  updatedAt: string;
}
