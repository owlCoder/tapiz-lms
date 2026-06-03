import type { PostAttachmentDto } from "./PostAttachmentDto";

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
  createdAt: Date;
  updatedAt: Date;
}
