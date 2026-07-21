import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";
import { StudentSubject } from "../../models/StudentSubject";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Student } from "../../models/Student";
import { StudentAvailabilityFiltersDto } from "../../dto/subject/StudentAvailabilityFiltersDto";

export interface ISubjectEnrollmentService {
  getStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  getSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  getSubjectStudentsPaged(subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<StudentSubject>>>;
  getAvailableStudents(subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<Student>>>;
  getBrowsableSubjects(studentId: number): Promise<Result<Subject[]>>;
  enrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  enrollStudentsBulk(assistantId: number, subjectId: number, studentIds: number[]): Promise<Result<{ enrolled: number[]; duplicates: number[] }>>;
  unenrollStudent(assistantId: number, subjectId: number, studentId: number): Promise<Result<void>>;
  selfEnrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
  selfUnenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
  enrollByCode(studentId: number, code: string): Promise<Result<Subject>>;
  regenerateEnrollCode(assistantId: number, subjectId: number): Promise<Result<string>>;
}
