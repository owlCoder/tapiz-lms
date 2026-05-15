export interface PostSummaryDto {
  id: number;
  title: string;
  isPublished: boolean;
  subject_id: number;
  assistant_id: number;
  attachmentCount: number;
  createdAt: string;
  updatedAt: string;
}
