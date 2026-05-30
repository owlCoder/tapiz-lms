export interface LoginResult {
  token?: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  twoFactorRequired?: boolean;
  twoFactorMethod?: "email" | "totp";
  email?: string;
  requiresTotpSetup?: boolean;
  tempToken?: string;
  facultyLogoUrl?: string | null;
}
