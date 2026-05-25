import { Student } from "@Domain/models/Student";
import { Session } from "@Domain/models/Session";

export class Attendance {
  id!: number;
  student!: Student;
  session!: Session;
  recordedAt!: Date;
}
