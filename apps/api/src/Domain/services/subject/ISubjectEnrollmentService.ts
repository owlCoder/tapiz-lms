import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";
import { StudentSubject } from "../../models/StudentSubject";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Student } from "../../models/Student";
import { StudentAvailabilityFiltersDto } from "../../dto/subject/StudentAvailabilityFiltersDto";

export interface ISubjectEnrollmentService {
  getStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  /**
   * Roster reads. `assistantId` is the caller, checked against the subject before anything is
   * returned: these expose other students' names and enrolment status, so a `subjectId` from
   * the request is not on its own permission to read it.
   */
  getSubjectStudents(assistantId: number, subjectId: number): Promise<Result<StudentSubject[]>>;
  getSubjectStudentsPaged(assistantId: number, subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<StudentSubject>>>;
  getAvailableStudents(assistantId: number, subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<Student>>>;
  getBrowsableSubjects(studentId: number): Promise<Result<Subject[]>>;
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  enrollStudentsBulk(assistantId: number, subjectId: number, studentIds: number[]): Promise<Result<{ enrolled: number[]; duplicates: number[] }>>;
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  selfEnrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
  selfUnenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
  enrollByCode(studentId: number, code: string): Promise<Result<Subject>>;
  regenerateEnrollCode(assistantId: number, subjectId: number): Promise<Result<string>>;
}
