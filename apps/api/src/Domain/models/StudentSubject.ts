import { Student } from "./Student";
import { Subject } from "./Subject";

export class StudentSubject {
  id!: number;
  student!: Student;
  subject!: Subject;
  enrolledAt!: Date;
}
