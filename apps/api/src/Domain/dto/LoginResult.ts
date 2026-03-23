export interface LoginResult {
  token?: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  // 2FA pending — no token yet, client must verify code
  twoFactorRequired?: boolean;
  email?: string;
}
