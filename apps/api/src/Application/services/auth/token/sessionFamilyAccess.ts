import type { UserRole } from "../../../../Domain/types";

type FamilyRevocationLookup = (userId: number, role: UserRole, familyId: string) => Promise<boolean>;
let lookup: FamilyRevocationLookup | undefined;
const revokedFamilies = new Set<string>();

const cacheKey = (userId: number, role: UserRole, familyId: string) => `${userId}:${role}:${familyId}`;

export function configureSessionFamilyAccess(nextLookup: FamilyRevocationLookup): void { lookup = nextLookup; }
export function markSessionFamilyRevoked(userId: number, role: UserRole, familyId: string): void { revokedFamilies.add(cacheKey(userId, role, familyId)); }

/** A negative result is never cached: every process checks the DB once per authenticated request, so revocation is immediate cluster-wide. */
export async function isSessionFamilyAccessRevoked(userId: number, role: UserRole, familyId: string): Promise<boolean> {
  const key = cacheKey(userId, role, familyId);
  if (revokedFamilies.has(key)) return true;
  if (!lookup) return false;
  const revoked = await lookup(userId, role, familyId);
  if (revoked) revokedFamilies.add(key);
  return revoked;
}
