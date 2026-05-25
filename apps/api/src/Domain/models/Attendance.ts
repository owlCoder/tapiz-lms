import { Student } from "./Student";
import { Session } from "./Session";

export class Attendance {
  id!: number;
  student!: Student;
  session!: Session;
  recordedAt!: Date;
}
