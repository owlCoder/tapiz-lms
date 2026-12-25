export type LoginMethod = "password" | "passkey" | "qr" | "two_factor" | "refresh";

export const loginMethods: readonly LoginMethod[] = [
  "password", "passkey", "qr", "two_factor", "refresh",
] as const;

/** A recorded successful sign-in (#159). */
export class LoginEvent {
  id!: number;
  userId!: number;
  role!: string;
  ipPrefix!: string | null;
  device!: string | null;
  method!: LoginMethod;
  isNewDevice!: boolean;
  notifiedAt!: Date | null;
  createdAt!: Date;
}

/**
 * What the login path knows about the request. Everything but the identity is optional: behind a
 * proxy the headers may be absent, and a sign-in must never fail because we could not describe it.
 */
export interface LoginContext {
  ipPrefix: string | null;
  device: string | null;
  method: LoginMethod;
}
