import type { IFileStorageProvider, UploadResult } from "../../Domain/ports/IFileStorageProvider";

export class HttpFileStorageService implements IFileStorageProvider {
  private readonly baseUrl: string;
  private readonly secret: string;

  constructor() {
    this.baseUrl = this.require("STORAGE_SERVICE_URL");
    this.secret  = this.require("STORAGE_SERVICE_SECRET");
  }

  private require(key: string): string {
    const val = process.env[key];
    if (!val) throw new Error(`Missing required env variable: ${key}`);
    return val;
  }

  private get headers(): Record<string, string> {
    return { "x-api-secret": this.secret };
  }

  async upload(fileName: string, mimeType: string, buffer: Buffer, folderPath = "posts"): Promise<UploadResult> {
    const form = new FormData();
    form.append("file", new Blob([buffer.buffer as ArrayBuffer], { type: mimeType }), fileName);
    form.append("folder", folderPath);

    const res = await fetch(`${this.baseUrl}/api/storage/upload`, {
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
    const res = await fetch(`${this.baseUrl}/api/storage/files/${encodeURIComponent(fileId)}`, {
      method:  "DELETE",
      headers: this.headers,
    });

    if (!res.ok && res.status !== 404) {
      const body = await res.text();
      throw new Error(`Storage delete failed (${res.status}): ${body}`);
    }
  }

  async getDownloadUrl(fileId: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/storage/download-url/${encodeURIComponent(fileId)}`, {
      headers: this.headers,
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage getDownloadUrl failed (${res.status}): ${body}`);
    }

    const data = await res.json() as { url: string };
    return data.url;
  }
}
