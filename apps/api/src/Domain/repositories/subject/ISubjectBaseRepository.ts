import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";

export interface SubjectRelatedUserIds {
  assistantIds: number[];
  studentIds: number[];
}

export interface ISubjectBaseRepository {
  findRelatedUserIds(subjectIds: number[]): Promise<Result<SubjectRelatedUserIds>>;
  findAll(): Promise<Result<Subject[]>>;
  findAllByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  /** All subjects owned by an assistant in this faculty (via `assistant.facultyId` join) — FM-scoped listing, mirrors `IAssistantRepository.findByFaculty`. Optional `studyProgramId` scopes to one program. */
  findByFaculty(facultyId: number, studyProgramId?: number): Promise<Result<Pick<Subject, "id" | "name" | "code" | "isActive" | "departmentId" | "assistant_id" | "weeklyHours" | "studyProgramId">[]>>;
  /** Sets/clears a subject's department link — ownership check happens in the calling service (`ensureFacultySubject`). */
  updateDepartment(subjectId: number, departmentId: number | null): Promise<Result<void>>;
  findById(id: number): Promise<Result<Subject | null>>;
  findByCode(code: string): Promise<Result<Subject | null>>;
  /**
   * Subject identity is `(code, academicYear, smer)` — the code repeats every academic year, and
   * one subject can legitimately run on several smer values. `name` is deliberately NOT part of
   * this: it is free text, so "ODP" and "Osnove distribuiranog programiranja" would otherwise both
   * be creatable for the same code and year.
   */
  findByCodeYearSmer(code: string, academicYear: string, smer: string): Promise<Result<Subject | null>>;
  findByEnrollCode(enrollCode: string): Promise<Result<Subject | null>>;

  /**
   * The faculty a subject belongs to, via its owning assistant.
   *
   * Authorization data, deliberately not a field on the subject model: `respond()` sends the
   * payload it was given rather than the schema-parsed result, so anything on that model is
   * visible to every caller of every subject endpoint.
   *
   * `null` when the subject does not exist or its assistant has no faculty — callers must treat
   * that as "cannot establish the pairing" and refuse, not as a match.
   */
  findFacultyIdById(subjectId: number): Promise<Result<number | null>>;
  setEnrollCode(subjectId: number, enrollCode: string): Promise<Result<Subject>>;
  save(subject: Partial<Subject>): Promise<Result<Subject>>;
  update(subject: Subject): Promise<Result<Subject>>;
  findInactiveByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
}
