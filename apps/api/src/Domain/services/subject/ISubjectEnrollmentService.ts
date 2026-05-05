import { Result } from "../../../core/Result";
import { Subject } from "../../models/Subject";
import { StudentSubject } from "../../models/StudentSubject";
import { PageQuery, PageResult } from "../../../core/pagination";
import { Student } from "../../models/Student";

export interface ISubjectEnrollmentService {
  getStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  getAvailableStudents( subjectId: number, query: PageQuery, filters: { smer?: string; enrollmentYear?: number; search?: string } ): Promise<Result<PageResult<Student>>>;
  getBrowsableSubjects(studentId: number): Promise<Result<Subject[]>>;
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  selfEnrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
  selfUnenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
}