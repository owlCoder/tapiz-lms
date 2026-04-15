import { Result } from "../../../core/Result";
import { StudentSubject } from "../../models/StudentSubject";
import { Subject } from "../../models/Subject";

export interface ISubjectEnrollmentRepository {
  findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>>;
  findStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>>;
  unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
}