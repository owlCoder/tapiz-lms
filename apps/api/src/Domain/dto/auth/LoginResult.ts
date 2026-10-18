export interface LoginResult {
  token?: string;
  refreshToken?: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  createdAt?: Date;
  twoFactorRequired?: boolean;
  challengeToken?: string;
  twoFactorMethod?: "email" | "totp";
  requiresTotpSetup?: boolean;
  tempToken?: string;
  facultyLogoUrl?: string | null;
}
