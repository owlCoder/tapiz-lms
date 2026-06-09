export interface PostAttachmentDto {
  id: number;
  post_id: number;
  fileId: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}
