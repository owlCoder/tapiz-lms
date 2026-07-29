import type { UserRole } from "../../types";
import type { LoginEvent, LoginMethod } from "../../models/LoginEvent";

export interface NewLoginEvent {
  userId: number;
  role: UserRole;
  ipPrefix: string | null;
  device: string | null;
  method: LoginMethod;
  isNewDevice: boolean;
}

/** Prior sign-in shape used to decide whether a new one is familiar. */
export interface KnownLoginFingerprint {
  ipPrefix: string | null;
  device: string | null;
}

export interface ILoginEventRepository {
  /**
   * Distinct (ipPrefix, device) pairs this account has signed in with recently.
   *
   * Returns the *set*, not the rows: the caller only asks "have we seen this before", and a person
   * who signs in daily from one laptop would otherwise pull hundreds of identical rows onto the
   * login path.
   */
  findRecentFingerprints(userId: number, role: UserRole, since: Date, limit: number): Promise<KnownLoginFingerprint[]>;

  create(event: NewLoginEvent): Promise<LoginEvent>;

  markNotified(id: number, notifiedAt: Date): Promise<void>;

  /** Recent sign-ins for the account, newest first, for the "where am I signed in" UI. */
  findRecentForUser(userId: number, role: UserRole, limit: number): Promise<LoginEvent[]>;

  /** Retention: drop everything older than the cutoff. Returns rows removed. */
  deleteOlderThan(cutoff: Date): Promise<number>;

  /** Account deletion cleanup, since `(user_id, role)` cannot be a cascading foreign key. */
  deleteForUser(userId: number, role: UserRole): Promise<number>;
}
