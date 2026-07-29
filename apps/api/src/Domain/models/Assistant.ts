import { DigestCadence } from "./DigestCadence";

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
  universityId!: number | null;
  facultyId!: number | null;
  departmentId!: number | null;
  chairId!: number | null;
  sessionSummaryEmailEnabled!: boolean;
  /** @deprecated Superseded by `digestCadence`; kept in sync until it is dropped. See #71. */
  weeklyDigestEmailEnabled!: boolean;
  digestCadence!: DigestCadence;
}
