export interface PublicMaterialAttachment {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  downloadUrl: string | null;
}

export interface PublicMaterialDetail {
  id: number;
  title: string;
  description: string;
  folder: string;
  attachments: PublicMaterialAttachment[];
}

export type PublicMaterialStatus = "loading" | "ok" | "expired" | "notfound";

export type AttachmentDownloadState = "idle" | "downloading" | "missing" | "error";
