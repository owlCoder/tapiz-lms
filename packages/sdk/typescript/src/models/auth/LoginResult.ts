export interface LoginResult {
  token?: string;
  /** Mobile session credential; web clients intentionally do not persist it. */
  refreshToken?: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  twoFactorRequired?: boolean;
  challengeToken?: string;
  twoFactorMethod?: "email" | "totp";
  email?: string;
  requiresTotpSetup?: boolean;
  tempToken?: string;
  facultyLogoUrl?: string | null;
}
