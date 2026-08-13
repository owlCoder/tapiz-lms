import type { Student } from "../Student";
import type { Session } from "../Session";

export class Attendance {
  id!: number;
  student!: Student;
  session!: Session;
  recordedAt!: Date;
}
