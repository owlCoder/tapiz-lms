import type { MaterialAttachmentDto } from "./MaterialAttachmentDto";

export interface MaterialSummaryDto {
  id: number;
  title: string;
  description: string;
  folder: string;
  sortOrder: number;
  subject_id: number;
  assistant_id: number;
  isPublished: boolean;
  isLocked: boolean;
  publishAt: string | null;
  expiresAt: string | null;
  lockAfter: string | null;
  notifyOnPublish: boolean;
  attachmentCount: number;
  attachments: MaterialAttachmentDto[];
  createdAt: string;
  updatedAt: string;
}
