import { Result } from "../../../core/Result";
import { Subject } from "../../models/Subject";
import { StudentSubject } from "../../models/StudentSubject";

export interface ISubjectEnrollmentService {
  getStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
}