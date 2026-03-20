import type { Student } from "./Student";
import type { Session } from "./Session";

export interface Attendance {
  id: number;
  student: Student;
  session: Session;
  recordedAt: string;
}

export interface MyAttendance {
  id: number;
  session: Session;
  recordedAt: string;
}
