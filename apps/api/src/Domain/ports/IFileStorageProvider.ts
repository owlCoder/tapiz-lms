export interface UploadResult {
  fileId: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export interface DownloadResult {
  body: Uint8Array;
  contentType: string | null;
  contentDisposition: string | null;
  contentLength: string | null;
}

export interface IFileStorageProvider {
  upload(fileName: string, mimeType: string, buffer: Buffer, folderPath?: string, isPublic?: boolean): Promise<UploadResult>;
  delete(fileId: string): Promise<void>;
  getDownloadUrl(fileId: string): Promise<string>;
  download(fileId: string): Promise<DownloadResult>;
}
