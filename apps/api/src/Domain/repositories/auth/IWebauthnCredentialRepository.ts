import type { UserRole } from "../../types";
import type { WebauthnCredential } from "../../models/WebauthnCredential";

export interface NewWebauthnCredential {
  userId: number;
  role: UserRole;
  credentialId: string;
  publicKey: string;
  counter: number;
  aaguid: string | null;
  label: string;
  deviceType: string | null;
  backedUp: boolean;
  transports: string[];
}

export interface IWebauthnCredentialRepository {
  findByUser(userId: number, role: UserRole): Promise<WebauthnCredential[]>;

  /**
   * Looked up by credential ID alone, without a user hint: at assertion time the browser returns
   * only the credential ID, and which account it belongs to is precisely what we are resolving.
   */
  findByCredentialId(credentialId: string): Promise<WebauthnCredential | null>;

  create(credential: NewWebauthnCredential): Promise<WebauthnCredential>;

  /** Bumped after every successful assertion; a counter that fails to advance means a clone. */
  updateCounter(id: number, counter: number, lastUsedAt: Date): Promise<void>;

  /** Scoped by owner as well as id so one user cannot revoke another's key by guessing an id. */
  deleteById(id: number, userId: number, role: UserRole): Promise<boolean>;

  /**
   * Cleanup hook for account deletion. `(userId, role)` is not a foreign key — see the note on
   * `webauthnCredentials` in auth.schema.ts — so nothing cascades and this must be called
   * explicitly when an account is removed.
   */
  deleteForUser(userId: number, role: UserRole): Promise<number>;

  countForUser(userId: number, role: UserRole): Promise<number>;
}
