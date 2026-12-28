import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../../shared/config";

export interface StorageAdminClientConfig {
  baseUrl: string;
  disabled?: boolean;
}

export interface StorageQuotaRow {
  scope: string;
  limitBytes: number;
  softThresholdPct: number;
  usage?: {
    usedBytes: number;
    freeBytes: number | null;
    usedPct: number;
    state: "ok" | "warning" | "exceeded";
  };
}

/**
 * Thin client for Tapiz Storage v2's admin-plane `PUT/DELETE /api/admin/quotas/:scope`,
 * used server-side to push the resolved storage quota (plan default or per-license
 * override — see `resolveStorageQuotaBytes` in `Application/services/license/
 * licenseShared.ts`) whenever a license is issued/activated/revoked/extended/expired.
 * Storage's `adminAuth` middleware verifies a short-lived HS256 JWT signed with the
 * same `JWT_SECRET` LMS already uses for user sessions (see `storage/src/middleware/
 * adminAuth.ts` — shared-secret deviation from the original JWKS design); this mints
 * that token itself rather than reusing a real user's session token, since this call
 * happens outside any HTTP request context.
 */
export class HttpStorageAdminClient {
  constructor(private readonly config: StorageAdminClientConfig) {}

  get disabled(): boolean {
    return this.config.disabled === true;
  }

  private serviceToken(): string {
    if (this.disabled) throw new Error("File storage is switched off");
    return jwt.sign({ sub: "lms-api", role: "super_admin" }, JWT_SECRET, { expiresIn: "1m" });
  }

  /**
   * One call, all scopes — the storage service already computes usage/state for every
   * quota row in a single query (`adminService.ts`'s `listQuotas`), so this must stay a
   * single bulk request rather than one call per institution.
   */
  async listQuotas(): Promise<StorageQuotaRow[]> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/quotas`, {
      headers: { authorization: `Bearer ${this.serviceToken()}` },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage listQuotas failed (${res.status}): ${body}`);
    }
    return (await res.json()) as StorageQuotaRow[];
  }

  async setQuota(scope: string, limitBytes: number): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/quotas/${encodeURIComponent(scope)}`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${this.serviceToken()}`,
      },
      body: JSON.stringify({ limitBytes }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage setQuota failed (${res.status}): ${body}`);
    }
  }

  async deleteQuota(scope: string): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/quotas/${encodeURIComponent(scope)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${this.serviceToken()}` },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage deleteQuota failed (${res.status}): ${body}`);
    }
  }

  /**
   * Opt-in BYOS (Bring Your Own Storage): registers an institution's own S3-
   * compatible bucket as a storage provider. Credentials are sent once, over
   * TLS, and encrypted at rest by the storage service (see
   * `tapiz-services/storage/src/providers/credentialCrypto.ts`) — LMS never
   * stores or re-reads them.
   */
  async createByosProvider(input: {
    id: string;
    endpoint: string;
    region: string;
    bucket: string;
    accessKeyId: string;
    secretAccessKey: string;
  }): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/providers`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.serviceToken()}` },
      body: JSON.stringify({
        id: input.id,
        kind: "s3",
        endpoint: input.endpoint,
        region: input.region,
        bucket: input.bucket,
        credentials: { accessKeyId: input.accessKeyId, secretAccessKey: input.secretAccessKey },
        isByos: true,
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage createByosProvider failed (${res.status}): ${body}`);
    }
  }

  /** Binds a scope prefix (e.g. "lms/faculty:42") to a provider id — the actual opt-in switch. */
  async setProviderScopeBinding(scope: string, providerId: string): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/providers/scope-bindings/${encodeURIComponent(scope)}`, {
      method: "PUT",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.serviceToken()}` },
      body: JSON.stringify({ providerId }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage setProviderScopeBinding failed (${res.status}): ${body}`);
    }
  }

  /** Removes the scope binding — the institution reverts to the shared Tapiz provider on the next upload. */
  async deleteProviderScopeBinding(scope: string): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/providers/scope-bindings/${encodeURIComponent(scope)}`, {
      method: "DELETE",
      headers: { authorization: `Bearer ${this.serviceToken()}` },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage deleteProviderScopeBinding failed (${res.status}): ${body}`);
    }
  }

  /** Resolves the current shared/default provider id — the migration source when an institution opts into BYOS. */
  async getDefaultProviderId(): Promise<string> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/providers`, {
      headers: { authorization: `Bearer ${this.serviceToken()}` },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage getDefaultProviderId failed (${res.status}): ${body}`);
    }
    const providers = (await res.json()) as { id: string; isDefault: boolean }[];
    const found = providers.find((p) => p.isDefault);
    if (!found) throw new Error("No default storage provider configured");
    return found.id;
  }

  /** Starts a Phase 3 migration job moving existing files under `scope` from the shared provider to the institution's own bucket. */
  async createProviderMigration(fromProviderId: string, toProviderId: string, scopePrefix: string): Promise<void> {
    const res = await fetch(`${this.config.baseUrl}/api/admin/migrations`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.serviceToken()}` },
      body: JSON.stringify({ fromProviderId, toProviderId, scopePrefix }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Storage createProviderMigration failed (${res.status}): ${body}`);
    }
  }
}
