import type { PlanType } from "../types";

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
  plan!: PlanType;
  planExpiresAt!: Date | null;
  planUpdatedAt!: Date | null;
  universityId!: number | null;
  facultyId!: number | null;
  departmentId!: number | null;
  chairId!: number | null;
}
