import type { Result } from "../../../shared/result";
import type {
  CreateExamTermDto,
  ExamRegistrationDto,
  ExamTermDto,
  StudentExamTermDto,
  UpdateExamTermDto,
} from "../../dto/exam/ExamDto";

export type ExamRegisterOutcome = "registered" | "duplicate" | "full";

export interface IExamRepository {
  listTermsBySubject(subjectId: number): Promise<Result<ExamTermDto[]>>;
  getTermById(id: number): Promise<Result<ExamTermDto>>;
  createTerm(subjectId: number, createdBy: number, dto: CreateExamTermDto): Promise<Result<ExamTermDto>>;
  updateTerm(id: number, dto: UpdateExamTermDto): Promise<Result<ExamTermDto>>;
  deleteTerm(id: number): Promise<Result<void>>;
  listRegistrations(termId: number): Promise<Result<ExamRegistrationDto[]>>;
  /** Upcoming terms across every subject the student is enrolled in, newest exam last. */
  listUpcomingTermsForStudent(studentId: number): Promise<Result<StudentExamTermDto[]>>;
  /**
   * Atomically registers the student while the term still has free capacity —
   * the capacity check and the INSERT run under a lock on the term row, so two
   * concurrent registrations for the last seat serialize instead of both
   * passing a stale count check.
   */
  register(termId: number, studentId: number): Promise<Result<ExamRegisterOutcome>>;
  /** Returns `false` when no registration existed. */
  unregister(termId: number, studentId: number): Promise<Result<boolean>>;
}
