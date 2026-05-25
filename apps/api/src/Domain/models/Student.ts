import { Attendance } from "@Domain/models/Attendance";
import { StudentSubject } from "@Domain/models/StudentSubject";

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
  twoFactorEnabled!: boolean;
  twoFactorMethod!: string;
  totpSecret!: string | null;
  totpRecoveryCodes!: string | null;
  createdAt!: Date;
  universityId!: number | null;
  facultyId!: number | null;
  attendances?: Attendance[];
  studentSubjects?: StudentSubject[];
}
