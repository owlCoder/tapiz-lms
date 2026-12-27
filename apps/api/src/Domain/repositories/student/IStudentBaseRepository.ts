import { Result } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { Student } from "../../models/Student";
import { DigestCadence } from "../../models/DigestCadence";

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

  /**
   * Faculty ids for a set of students, as a map keyed by student id.
   *
   * For authorization checks over a batch (bulk enrolment). One query for the whole set — a
   * lookup per student would be an unbounded fan-out against a 20-connection budget. Ids that do
   * not exist are simply absent from the map, so callers see "no faculty" rather than a match.
   */
  findFacultyIdsByIds(ids: number[]): Promise<Result<Map<number, number | null>>>;
  findByEmail(email: string): Promise<Result<Student | null>>;
  findByIndexNumber(smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<Student | null>>;
  /** Email and index-number conflicts for a new registration, answered in a single round-trip. */
  findRegistrationConflicts(email: string, smer: string, indexNumber: number, enrollmentYear: number): Promise<Result<{ emailTaken: boolean; indexTaken: boolean }>>;
  save(student: Partial<Student>): Promise<Result<Student>>;
  /**
   * Bulk existence check for a roster import: which of these emails and which of these
   * (smer, indexNumber, enrollmentYear) triples are already taken.
   *
   * Deliberately global, not faculty-scoped, because both constraints are global — `email` is
   * unique across the table and the partial unique index spans all faculties. Two queries total,
   * regardless of row count, so an import cannot fan out per-row DB calls.
   */
  findExistingIdentities(
    emails: string[],
    indexTriples: { smer: string; indexNumber: number; enrollmentYear: number }[],
  ): Promise<Result<{ emails: Set<string>; indexKeys: Set<string> }>>;
  /** Insert many students in one statement. Used only by the roster import. */
  saveMany(rows: Partial<Student>[]): Promise<Result<Student[]>>;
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
  /**
   * Approves exactly the given pending students of one faculty, atomically. If any id is unknown
   * or belongs to another faculty nothing is changed and those ids are returned as `outOfScope`.
   */
  approvePending(ids: number[], facultyId: number, approver: StudentApprover): Promise<Result<StudentApprovalOutcome>>;
  deleteStudent(id: number): Promise<Result<void>>;
  updateFaculty(id: number, universityId: number | null, facultyId: number | null): Promise<Result<void>>;
  findByFaculty(facultyId: number): Promise<Result<Student[]>>;
  findPendingByFaculty(facultyId: number): Promise<Result<Student[]>>;
  /** Digest cadence (#71) — the student's only email preference. `null` when the student is gone. */
  getDigestCadence(id: number): Promise<Result<DigestCadence | null>>;
  setDigestCadence(id: number, cadence: DigestCadence): Promise<Result<void>>;
}

export interface StudentApprover {
  id: number;
  role: "assistant" | "faculty_manager" | "super_admin";
}

export interface StudentApprovalOutcome {
  approved: number[];
  alreadyApproved: number[];
  outOfScope: number[];
}
