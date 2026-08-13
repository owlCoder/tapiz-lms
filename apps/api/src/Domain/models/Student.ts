import type { Attendance } from "./attendance/Attendance";
import type { DigestCadence } from "./DigestCadence";
import type { StudentSubject } from "./StudentSubject";

export class Student {
  id!: number;
  smer!: string;
  indexNumber!: number;
  enrollmentYear!: number;
  lastName!: string;
  firstName!: string;
  email!: string;
  passwordHash!: string;
  grupa!: number | null;
  isActive!: boolean;
  isApproved!: boolean;
  twoFactorEnabled!: boolean;
  twoFactorMethod!: string;
  totpSecret!: string | null;
  totpRecoveryCodes!: string | null;
  createdAt!: Date;
  universityId!: number | null;
  facultyId!: number | null;
  allowDuplicateIndex!: boolean;
  digestCadence!: DigestCadence;
  attendances?: Attendance[];
  studentSubjects?: StudentSubject[];
}
