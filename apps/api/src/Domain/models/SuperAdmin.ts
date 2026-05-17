export interface SuperAdmin {
  id: number;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  twoFactorEnabled: boolean | null;
  twoFactorMethod: string | null;
  totpSecret: string | null;
  totpRecoveryCodes: string | null;
  lastLoginAt: Date | null;
  isActive: boolean | null;
  createdAt: Date | null;
}
