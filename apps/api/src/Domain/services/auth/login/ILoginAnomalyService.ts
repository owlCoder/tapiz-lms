import type { UserRole } from "../../../types";
import type { LoginContext, LoginEvent } from "../../../models/LoginEvent";

export interface RecordLoginInput {
  userId: number;
  role: UserRole;
  email: string;
  context: LoginContext;
}

export interface ILoginAnomalyService {
  /**
   * Records a successful sign-in and notifies the account holder if it looks new.
   *
   * Never throws and never returns a failure the caller must handle: a sign-in that already
   * succeeded must not be undone because we could not describe or record it.
   */
  recordLogin(input: RecordLoginInput): Promise<void>;

  /** Recent sign-ins for the signed-in account, newest first. */
  getRecentForUser(userId: number, role: UserRole): Promise<LoginEvent[]>;

  /** Retention job entry point. Returns rows removed. */
  purgeOlderThan(cutoff: Date): Promise<number>;
}
