import type { DownloadResult, IFileStorageProvider, UploadResult } from "../../Domain/ports/IFileStorageProvider";

export interface FileStorageConfig {
  baseUrl: string;
  secret: string;
}

export class HttpFileStorageService implements IFileStorageProvider {
  constructor(private readonly config: FileStorageConfig) {}

  private get headers(): Record<string, string> {
    return { "x-api-secret": this.config.secret };
  }

  async upload(fileName: string, mimeType: string, buffer: Buffer, folderPath = "posts", isPublic = false): Promise<UploadResult> {
    const form = new FormData();
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    form.append("file", new Blob([arrayBuffer], { type: mimeType }), fileName);
    form.append("folder", folderPath);
    form.append("isPublic", isPublic ? "true" : "false");

    const res = await fetch(`${this.config.baseUrl}/api/storage/upload`, {
      method:  "POST",
      headers: this.headers,
      body:    form,
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage upload failed (${res.status}): ${body}`);
    }

    return res.json() as Promise<UploadResult>;
  }

  async delete(fileId: string): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/storage/files/${encodeURIComponent(fileId)}`, {
      method:  "DELETE",
      headers: this.headers,
    });

    if (!res.ok && res.status !== 404) {
      const body = await res.text();
      throw new Error(`Storage delete failed (${res.status}): ${body}`);
    }
  }

  async getDownloadUrl(fileId: string): Promise<string> {
    const res = await fetch(`${this.config.baseUrl}/api/storage/download-url/${encodeURIComponent(fileId)}`, {
      headers: this.headers,
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage getDownloadUrl failed (${res.status}): ${body}`);
    }

    const data = await res.json() as { url: string };
    return data.url;
  }

  async download(fileId: string): Promise<DownloadResult> {
    const res = await fetch(`${this.config.baseUrl}/api/storage/download/content/${encodeURIComponent(fileId)}`, {
      headers: this.headers,
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage download failed (${res.status}): ${body}`);
    }

    return {
      body: new Uint8Array(await res.arrayBuffer()),
      contentType: res.headers.get("content-type"),
      contentDisposition: res.headers.get("content-disposition"),
      contentLength: res.headers.get("content-length"),
    };
  }
}
