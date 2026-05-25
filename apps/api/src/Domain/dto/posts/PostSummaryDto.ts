import type { PostAttachmentDto } from "@Domain/dto/posts/PostAttachmentDto";

export interface PostSummaryDto {
  id: number;
  title: string;
  contentPreview: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachmentCount: number;
  attachments: PostAttachmentDto[];
  createdAt: Date;
  updatedAt: Date;
}
