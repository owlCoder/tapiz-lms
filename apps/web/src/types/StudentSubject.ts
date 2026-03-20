import type { Student } from "./Student";
import type { Subject } from "./Subject";

export interface StudentSubject {
  id: number;
  student: Student;
  subject: Subject;
  enrolledAt: string;
}
