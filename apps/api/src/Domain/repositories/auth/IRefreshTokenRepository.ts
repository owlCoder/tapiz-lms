import type { UserRole } from "../../types";

/** A stored refresh token's status. Only the `jti` is persisted, never the token string. */
export interface StoredRefreshToken {
  id: number;
  jti: string;
  userId: number;
  role: UserRole;
  replacedBy: string | null;
  usedAt: Date | null;
  revokedAt: Date | null;
  expiresAt: Date;
  createdAt: Date;
}

export interface NewRefreshToken {
  jti: string;
  userId: number;
  role: UserRole;
  expiresAt: Date;
}

export interface IRefreshTokenRepository {
  create(token: NewRefreshToken): Promise<StoredRefreshToken>;

  findByJti(jti: string): Promise<StoredRefreshToken | null>;

  /**
   * Marks a token spent and records its successor, in a single conditional update.
   *
   * Returns false when the row was already spent or revoked, which is what makes concurrent
   * refreshes safe: two requests presenting the same token race here, exactly one wins, and the
   * loser is treated as a replay rather than both being issued a session.
   */
  markUsed(jti: string, replacedBy: string, usedAt: Date): Promise<boolean>;

  /**
   * Revokes every live token for an account. Called after a detected reuse: once a token is
   * known to have leaked, the whole family is suspect, not just the replayed one.
   */
  revokeAllForUser(userId: number, role: UserRole, revokedAt: Date): Promise<number>;

  /** Explicit sign-out of a single token. */
  revoke(jti: string, revokedAt: Date): Promise<void>;

  /** Retention: drop tokens that expired before the cutoff. Returns rows removed. */
  deleteExpiredBefore(cutoff: Date): Promise<number>;

  /** Account deletion cleanup, since `(user_id, role)` cannot be a cascading foreign key. */
  deleteForUser(userId: number, role: UserRole): Promise<number>;
}
