import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Student } from "../../models/Student";

export interface StudentFilterOptions {
  smerOptions: string[];
  enrollmentYearOptions: number[];
}

export interface IStudentBaseRepository {
  findAll(): Promise<Result<Student[]>>;
  findAllPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc", universityId?: number, facultyId?: number, approvedOnly?: boolean): Promise<Result<PageResult<Student>>>;
  findFilterOptions(facultyId: number): Promise<Result<StudentFilterOptions>>;
  findById(id: number): Promise<Result<Student>>;
  findByIdFull(id: number): Promise<Result<Student>>;
  findByEmail(email: string): Promise<Result<Student | null>>;
  findByIndexNumber(smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<Student | null>>;
  save(student: Partial<Student>): Promise<Result<Student>>;
  update(student: Student): Promise<Result<Student>>;
  count(): Promise<Result<number>>;
  countActiveByFaculty(facultyId: number): Promise<Result<number>>;
  /** Active+approved student counts for many faculties in one grouped query. Faculties with no students are omitted from the map. */
  countActiveByFaculties(facultyIds: number[]): Promise<Result<Map<number, number>>>;
  /**
   * Distinct active-student count per department, broken down by `students.smer` (free-text
   * field, e.g. "PR") — approximated via student → student_subjects → subjects →
   * subject_assistants → assistants.departmentId (there is no direct student→department link in
   * this schema — see `DepartmentUsageService` for the caveat this implies). Returns a `Map` keyed
   * by departmentId, each value a `Map` keyed by smer (normalized/trimmed) to distinct
   * active-student count for that department+smer pair; sum the inner map for the department total.
   */
  countActiveByDepartmentsGroupedBySmer(departmentIds: number[]): Promise<Result<Map<number, Map<string, number>>>>;
  setActive(id: number, isActive: boolean): Promise<Result<void>>;
  setApproved(id: number, isApproved: boolean): Promise<Result<void>>;
  deleteStudent(id: number): Promise<Result<void>>;
  updateFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>>;
  findByFaculty(facultyId: number): Promise<Result<Student[]>>;
  findPendingByFaculty(facultyId: number): Promise<Result<Student[]>>;
}
