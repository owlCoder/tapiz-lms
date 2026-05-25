import { Student } from "@Domain/models/Student";
import { Subject } from "@Domain/models/Subject";

export class StudentSubject {
  id!: number;
  student!: Student;
  subject!: Subject;
  enrolledAt!: Date;
}
