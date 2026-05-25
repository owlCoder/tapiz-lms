import type { PostAttachmentDto } from "@Domain/dto/posts/PostAttachmentDto";

export interface PostDetailDto {
  id: number;
  title: string;
  content: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachments: PostAttachmentDto[];
  createdAt: Date;
  updatedAt: Date;
}
