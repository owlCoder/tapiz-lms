import { PageQuery, PageResult } from "../../../core/pagination";
import { Result } from "../../../core/Result";
import { Student } from "../../models/Student";
import { StudentSubject } from "../../models/StudentSubject";
import { Subject } from "../../models/Subject";

export interface ISubjectEnrollmentRepository {
  findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>>;
  findStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  findAvailableStudentsPaged( subjectId: number, query: PageQuery, filters: { smer?: string; enrollmentYear?: number; search?: string } ): Promise<Result<PageResult<Student>>>;
  findBrowsableSubjects(studentId: number, studentSmer: string): Promise<Result<Subject[]>>;
  enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>>;
  unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
}
