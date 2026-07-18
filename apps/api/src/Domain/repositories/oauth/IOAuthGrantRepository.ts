import type { Result } from "../../../shared/result";
import type { UserRole } from "../../types";

export interface OAuthGrantDto {
  id: number;
  clientId: string;
  createdAt: Date;
  lastUsedAt: Date;
}

export interface IOAuthGrantRepository {
  /** Insert-or-touch: creates the (user, role, client) grant on first token issuance, else bumps `lastUsedAt` and un-revokes it (a fresh login re-authorizes). */
  upsertActive(userId: number, role: UserRole, clientId: string): Promise<Result<{ id: number }>>;
  /** Every non-revoked grant for a user, most recently used first. */
  listActive(userId: number, role: UserRole): Promise<Result<OAuthGrantDto[]>>;
  /** Revokes a grant, scoped to its owner — returns `false` if no matching, still-active grant exists. */
  revoke(id: number, userId: number, role: UserRole): Promise<Result<boolean>>;
}
