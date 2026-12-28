import type {
  ConditionalDownloadResult,
  IFileStorageProvider,
  StoredFileListResult,
  UploadResult,
} from "../../Domain/ports/IFileStorageProvider";

export interface FileStorageConfig {
  baseUrl: string;
  secret: string;
  disabled?: boolean;
}

/** A storage call that got past the checks in the services while storage is switched off. */
export class FileStorageDisabledError extends Error {
  constructor() {
    super("File storage is switched off");
    this.name = "FileStorageDisabledError";
  }
}

/**
 * Thrown when Tapiz Storage v2 returns 404 for a file the LMS still has a record for. Callers turn
 * it into `MessageCode.FILE_NOT_FOUND` and keep the record.
 */
export class StorageFileNotFoundError extends Error {
  constructor(fileId: string) {
    super(`Storage file not found: ${fileId}`);
    this.name = "StorageFileNotFoundError";
  }
}

interface V2UploadResponse {
  fileId: string;
  name: string;
  size: number;
}

interface V2ListResponse {
  items: Array<{
    id: string;
    folderPath: string;
    name: string;
    mimeType: string;
    sizeBytes: number;
    createdBy: string;
    createdAt: string;
  }>;
  nextCursor: string | null;
}

/**
 * Tapiz Storage v2 client (`/api/v2/*`, data plane, `x-api-secret`). Replaces
 * the retired `/api/storage/*` legacy adapter — every method now requires a
 * `scope` (v2's opaque hierarchical tenant path, e.g.
 * `lms/faculty:42/subject:301`) since v2 enforces that the caller's claimed
 * scope matches the file's own scope before allowing access (see
 * `IFileStorageProvider`'s doc comment).
 */
export class HttpFileStorageService implements IFileStorageProvider {
  constructor(private readonly config: FileStorageConfig) {}

  get disabled(): boolean {
    return this.config.disabled === true;
  }

  /** Every request goes through these headers, so nothing reaches the service while it is off. */
  private get headers(): Record<string, string> {
    if (this.disabled) throw new FileStorageDisabledError();
    return { "x-api-secret": this.config.secret };
  }

  async upload(
    fileName: string,
    mimeType: string,
    buffer: Buffer,
    scope: string,
    actor: string,
    folderPath?: string,
    isPublic = false,
  ): Promise<UploadResult> {
    const form = new FormData();
    const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
    form.append("file", new Blob([arrayBuffer], { type: mimeType }), fileName);
    form.append("scope", scope);
    form.append("actor", actor);
    if (folderPath) form.append("folder", folderPath);
    form.append("visibility", isPublic ? "public" : "private");

    const res = await fetch(`${this.config.baseUrl}/api/v2/files`, {
      method:  "POST",
      headers: this.headers,
      body:    form,
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage upload failed (${res.status}): ${body}`);
    }

    const data = await res.json() as V2UploadResponse;
    return { fileId: data.fileId, fileName: data.name, mimeType, size: data.size };
  }

  async list(
    scope: string,
    options: { folderPath?: string; cursor?: string; limit?: number; descendants?: boolean } = {},
  ): Promise<StoredFileListResult> {
    const query = new URLSearchParams({ scope });
    if (options.folderPath) query.set("folder", options.folderPath);
    if (options.cursor) query.set("cursor", options.cursor);
    if (options.limit != null) query.set("limit", String(options.limit));
    if (options.descendants) query.set("descendants", "true");

    const res = await fetch(`${this.config.baseUrl}/api/v2/files?${query.toString()}`, {
      headers: this.headers,
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage list failed (${res.status}): ${body}`);
    }

    const data = await res.json() as V2ListResponse;
    return {
      items: data.items.map((item) => ({
        fileId: item.id,
        folderPath: item.folderPath,
        name: item.name,
        mimeType: item.mimeType,
        sizeBytes: item.sizeBytes,
        createdBy: item.createdBy,
        createdAt: item.createdAt,
      })),
      nextCursor: data.nextCursor,
    };
  }

  async updateFolderPath(fileId: string, scope: string, folderPath: string, actor: string): Promise<void> {
    const res = await fetch(
      `${this.config.baseUrl}/api/v2/files/${encodeURIComponent(fileId)}?scope=${encodeURIComponent(scope)}`,
      {
        method: "PATCH",
        headers: {
          ...this.headers,
          "x-actor": actor,
          "content-type": "application/json",
        },
        body: JSON.stringify({ folderPath }),
      },
    );

    if (res.status === 404) throw new StorageFileNotFoundError(fileId);
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage patch failed (${res.status}): ${body}`);
    }
  }

  async delete(fileId: string, scope: string, actor?: string): Promise<void> {
    const headers: Record<string, string> = { ...this.headers };
    if (actor) headers["x-actor"] = actor;
    const res = await fetch(
      `${this.config.baseUrl}/api/v2/files/${encodeURIComponent(fileId)}?scope=${encodeURIComponent(scope)}`,
      { method: "DELETE", headers },
    );

    if (!res.ok && res.status !== 404) {
      const body = await res.text();
      throw new Error(`Storage delete failed (${res.status}): ${body}`);
    }
  }

  async getDownloadUrl(fileId: string, scope: string): Promise<string> {
    const res = await fetch(
      `${this.config.baseUrl}/api/v2/files/${encodeURIComponent(fileId)}/download-url?scope=${encodeURIComponent(scope)}`,
      { headers: this.headers },
    );

    if (res.status === 404) throw new StorageFileNotFoundError(fileId);
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage getDownloadUrl failed (${res.status}): ${body}`);
    }

    const data = await res.json() as { url: string };
    return data.url;
  }

  async download(fileId: string, scope: string, ifNoneMatch?: string): Promise<ConditionalDownloadResult> {
    const headers: Record<string, string> = { ...this.headers };
    if (ifNoneMatch) headers["If-None-Match"] = ifNoneMatch;

    const res = await fetch(
      `${this.config.baseUrl}/api/v2/files/${encodeURIComponent(fileId)}/content?scope=${encodeURIComponent(scope)}`,
      { headers },
    );

    if (res.status === 304) return { notModified: true, etag: res.headers.get("etag") };
    if (res.status === 404) throw new StorageFileNotFoundError(fileId);
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage download failed (${res.status}): ${body}`);
    }

    return {
      body: new Uint8Array(await res.arrayBuffer()),
      contentType: res.headers.get("content-type"),
      contentDisposition: res.headers.get("content-disposition"),
      contentLength: res.headers.get("content-length"),
      etag: res.headers.get("etag"),
    };
  }
}
