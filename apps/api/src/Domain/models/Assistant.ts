export class Assistant {
  id!: number;
  email!: string;
  passwordHash!: string;
  firstName!: string;
  lastName!: string;
  isActive!: boolean;
  lastLoginAt!: Date | null;
  twoFactorEnabled!: boolean;
  twoFactorMethod!: string;
  totpSecret!: string | null;
  totpRecoveryCodes!: string | null;
  createdAt!: Date;
}
