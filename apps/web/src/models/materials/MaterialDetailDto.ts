import type { MaterialAttachmentDto } from "./MaterialAttachmentDto";

export interface MaterialDetailDto {
  id: number;
  title: string;
  description: string;
  folder: string;
  subject_id: number;
  assistant_id: number;
  attachments: MaterialAttachmentDto[];
  createdAt: string;
  updatedAt: string;
}
