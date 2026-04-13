export interface LoginResult {
  token?: string;
  role?: string;
  firstName?: string;
  lastName?: string;

  twoFactorRequired?: boolean;
  email?: string;
}
