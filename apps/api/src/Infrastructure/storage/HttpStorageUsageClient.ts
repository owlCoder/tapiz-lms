import type { SubjectStorageUsageDto } from "../../Domain/dto/subject/SubjectStorageUsageDto";

export interface StorageUsageClientConfig {
  baseUrl: string;
  secret: string;
  disabled?: boolean;
}

/**
 * Thin client for Tapiz Storage v2's data-plane `GET /api/v2/usage` (planstorage.md
 * section 4) — the LMS usage indicator for a subject's storage quota. Separate from
 * `HttpFileStorageService` since that one is the `IFileStorageProvider` port (upload/
 * delete/download); this is read-only and has no file-operation surface.
 */
export class HttpStorageUsageClient {
  constructor(private readonly config: StorageUsageClientConfig) {}

  get disabled(): boolean {
    return this.config.disabled === true;
  }

  async getUsage(scope: string): Promise<SubjectStorageUsageDto> {
    if (this.disabled) throw new Error("File storage is switched off");
    const res = await fetch(`${this.config.baseUrl}/api/v2/usage?scope=${encodeURIComponent(scope)}`, {
      headers: { "x-api-secret": this.config.secret },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage getUsage failed (${res.status}): ${body}`);
    }

    return res.json() as Promise<SubjectStorageUsageDto>;
  }
}
