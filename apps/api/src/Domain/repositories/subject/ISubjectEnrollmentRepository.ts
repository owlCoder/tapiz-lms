import { PageQuery, PageResult } from "../../../shared/pagination";
import { Result } from "../../../shared/result";
import { Student } from "../../models/Student";
import { StudentSubject } from "../../models/StudentSubject";
import { Subject } from "../../models/Subject";
import { StudentAvailabilityFiltersDto } from "../../dto/subject/StudentAvailabilityFiltersDto";

export interface ISubjectEnrollmentRepository {
  findEnrollment(studentId: number, subjectId: number): Promise<Result<StudentSubject | null>>;
  findStudentSubjects(studentId: number): Promise<Result<Subject[]>>;
  findSubjectStudents(subjectId: number): Promise<Result<StudentSubject[]>>;
  findSubjectStudentsPaged(subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<StudentSubject>>>;
  findAvailableStudentsPaged(subjectId: number, query: PageQuery, filters: StudentAvailabilityFiltersDto): Promise<Result<PageResult<Student>>>;
  findBrowsableSubjects(studentId: number, studentSmer: string, facultyId?: number): Promise<Result<Subject[]>>;
  enrollStudent(studentId: number, subjectId: number): Promise<Result<StudentSubject>>;
  enrollStudentsBulk(studentIds: number[], subjectId: number): Promise<Result<{ enrolled: number[]; duplicates: number[] }>>;
  unenrollStudent(studentId: number, subjectId: number): Promise<Result<void>>;
}
