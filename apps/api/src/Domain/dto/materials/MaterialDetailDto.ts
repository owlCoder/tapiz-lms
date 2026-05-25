import type { MaterialAttachmentDto } from "@Domain/dto/materials/MaterialAttachmentDto";

export interface MaterialDetailDto {
  id: number;
  title: string;
  description: string;
  folder: string;
  sortOrder: number;
  subject_id: number;
  assistant_id: number;
  attachments: MaterialAttachmentDto[];
  createdAt: Date;
  updatedAt: Date;
}
