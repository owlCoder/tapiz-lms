import type { UserRole } from "../../../../Domain/types";
import { RevocationStoreUntrustedError, type ISessionRevocationStore } from "../../../../Domain/ports/ISessionRevocationStore";
import { runInBackground } from "../../../../Infrastructure/background/backgroundTask";

type FamilyRevocationLookup = (userId: number, role: UserRole, familyId: string) => Promise<boolean>;
let lookup: FamilyRevocationLookup | undefined;
let store: ISessionRevocationStore | undefined;
let rebuild: (() => Promise<unknown>) | undefined;
let rebuildInFlight = false;
const revokedFamilies = new Set<string>();

const cacheKey = (userId: number, role: UserRole, familyId: string) => `${userId}:${role}:${familyId}`;

export function configureSessionFamilyAccess(
  nextLookup: FamilyRevocationLookup,
  nextStore?: ISessionRevocationStore,
  nextRebuild?: () => Promise<unknown>,
): void {
  lookup = nextLookup;
  store = nextStore;
  rebuild = nextRebuild;
}

/** One rebuild per instance at a time; the store's own lock keeps instances from duplicating it. */
function requestRebuild(): void {
  if (!rebuild || rebuildInFlight) return;
  rebuildInFlight = true;
  runInBackground("session-revocation-rebuild", rebuild().finally(() => { rebuildInFlight = false; }));
}

/** Call after the revocation is committed to the DB; publishes it to every instance via the shared store. */
export async function markSessionFamilyRevoked(userId: number, role: UserRole, familyId: string): Promise<void> {
  revokedFamilies.add(cacheKey(userId, role, familyId));
  await store?.markRevoked(userId, role, familyId);
}

/**
 * Runs on every authenticated request. The shared store answers it without a database connection,
 * which is what keeps bursts (a lecture hall scanning one QR) from exhausting the small Postgres
 * connection budget. Only when the store is unreachable does the request fall back to the DB.
 */
export async function isSessionFamilyAccessRevoked(userId: number, role: UserRole, familyId: string): Promise<boolean> {
  const key = cacheKey(userId, role, familyId);
  if (revokedFamilies.has(key)) return true;
  if (store) {
    try {
      const revoked = await store.isRevoked(userId, role, familyId);
      if (revoked) revokedFamilies.add(key);
      return revoked;
    } catch (e) {
      // Store unreachable, or reachable but possibly missing a marker: either way only the
      // database can answer. An untrusted store is repaired in the background.
      if (e instanceof RevocationStoreUntrustedError) requestRebuild();
    }
  }
  if (!lookup) return false;
  const revoked = await lookup(userId, role, familyId);
  if (revoked) revokedFamilies.add(key);
  return revoked;
}
