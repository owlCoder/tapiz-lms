import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";

export interface ISubjectBaseRepository {
  findAll(): Promise<Result<Subject[]>>;
  findAllByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  /** All subjects owned by an assistant in this faculty (via `assistant.facultyId` join) — FM-scoped listing, mirrors `IAssistantRepository.findByFaculty`. Optional `studyProgramId` scopes to one program. */
  findByFaculty(facultyId: number, studyProgramId?: number): Promise<Result<Pick<Subject, "id" | "name" | "code" | "isActive" | "departmentId" | "assistant_id" | "weeklyHours" | "studyProgramId">[]>>;
  /** Sets/clears a subject's department link — ownership check happens in the calling service (`ensureFacultySubject`). */
  updateDepartment(subjectId: number, departmentId: number | null): Promise<Result<void>>;
  findById(id: number): Promise<Result<Subject | null>>;
  findByCode(code: string): Promise<Result<Subject | null>>;
  findByNameCodeYear(name: string, code: string, academicYear: string): Promise<Result<Subject | null>>;
  findByEnrollCode(enrollCode: string): Promise<Result<Subject | null>>;
  setEnrollCode(subjectId: number, enrollCode: string): Promise<Result<Subject>>;
  save(subject: Partial<Subject>): Promise<Result<Subject>>;
  update(subject: Subject): Promise<Result<Subject>>;
  findInactiveByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
}
