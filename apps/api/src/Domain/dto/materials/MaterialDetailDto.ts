import type { MaterialAttachmentDto } from "./MaterialAttachmentDto";

export interface MaterialDetailDto {
  id: number;
  title: string;
  description: string;
  folder: string;
  sortOrder: number;
  subject_id: number;
  assistant_id: number;
  isPublished: boolean;
  isLocked: boolean;
  attachments: MaterialAttachmentDto[];
  publishAt: Date | null;
  expiresAt: Date | null;
  lockAfter: Date | null;
  notifyOnPublish: boolean;
  createdAt: Date;
  updatedAt: Date;
}
