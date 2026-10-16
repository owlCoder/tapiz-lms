import type { UserRole } from "../types";
import type { RevokedSessionFamily } from "../repositories/auth/IRefreshTokenRepository";

/**
 * Thrown by `isRevoked` when the store is reachable but its "no marker" answer cannot be trusted:
 * a marker publish failed somewhere, or the markers were never (re)built after a restart. The
 * caller must fall back to the authoritative database check, exactly as when the store is down.
 */
export class RevocationStoreUntrustedError extends Error {
  constructor() {
    super("Session revocation markers are not known to be complete");
    this.name = "RevocationStoreUntrustedError";
  }
}

/**
 * Shared, cross-instance record of revoked session families, read on every authenticated request.
 *
 * It exists so the auth hot path (a lecture hall of simultaneous QR scans) never needs a database
 * connection. The absence of a marker is only meaningful while the store is trusted: `isRevoked`
 * throws (unreachable or {@link RevocationStoreUntrustedError}) instead of answering "not revoked"
 * whenever a marker might be missing, and the caller then falls back to the database.
 */
export interface ISessionRevocationStore {
  /** How long a marker must live: the access-token lifetime plus a margin. */
  readonly markerWindowSeconds: number;
  isRevoked(userId: number, role: UserRole, familyId: string): Promise<boolean>;
  /**
   * Never throws, because the authoritative revocation is already committed to the DB. When the
   * marker cannot be written it withdraws trust instead, so other instances check the DB.
   */
  markRevoked(userId: number, role: UserRole, familyId: string): Promise<void>;
  /** Takes the rebuild lock and returns the fence to pass to `restore`, or null when another instance holds it. */
  beginRestore(): Promise<string | null>;
  /** Republishes every marker and trusts the store again, unless trust was withdrawn after `fence` was taken. */
  restore(families: RevokedSessionFamily[], fence: string): Promise<void>;
}
