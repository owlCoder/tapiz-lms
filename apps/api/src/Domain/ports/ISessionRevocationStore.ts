import type { UserRole } from "../types";

/**
 * Shared, cross-instance record of revoked session families, read on every authenticated request.
 *
 * It exists so the auth hot path (a lecture hall of simultaneous QR scans) never needs a database
 * connection. `isRevoked` throwing means the store is unreachable, not "not revoked": the caller
 * then falls back to the authoritative database check.
 */
export interface ISessionRevocationStore {
  isRevoked(userId: number, role: UserRole, familyId: string): Promise<boolean>;
  /** Best-effort: never throws, because the authoritative revocation is already committed to the DB. */
  markRevoked(userId: number, role: UserRole, familyId: string): Promise<void>;
}
