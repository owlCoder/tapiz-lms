import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../../shared/config";

export interface StorageAdminClientConfig {
  baseUrl: string;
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

  private serviceToken(): string {
    return jwt.sign({ sub: "lms-api", role: "super_admin" }, JWT_SECRET, { expiresIn: "1m" });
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
}
