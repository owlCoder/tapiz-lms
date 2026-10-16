import type { IRefreshTokenRepository } from "../../../../Domain/repositories/auth/IRefreshTokenRepository";
import type { ISessionRevocationStore } from "../../../../Domain/ports/ISessionRevocationStore";

export interface ReconcileResult {
  /** False when another instance was already rebuilding. */
  rebuilt: boolean;
  families: number;
}

/**
 * Rebuilds the shared revocation markers from the database, which is the source of truth, and
 * marks the store trusted again. Runs from the scheduled cron and whenever an auth check finds
 * the store untrusted, so a lost marker is repaired instead of silently accepted.
 */
export class SessionRevocationReconciler {
  constructor(
    private readonly repo: Pick<IRefreshTokenRepository, "listFamiliesRevokedSince">,
    private readonly store: ISessionRevocationStore,
  ) {}

  async reconcile(): Promise<ReconcileResult> {
    const fence = await this.store.beginRestore();
    if (fence === null) return { rebuilt: false, families: 0 };
    const since = new Date(Date.now() - this.store.markerWindowSeconds * 1000);
    const families = await this.repo.listFamiliesRevokedSince(since);
    await this.store.restore(families, fence);
    return { rebuilt: true, families: families.length };
  }
}
