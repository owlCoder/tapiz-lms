import type { Result } from "../../../shared/result";
import type {
  CreateExamTermDto,
  EligibilityConditionDto,
  ExamRegistrationDto,
  ExamSeatAssignmentDto,
  ExamTermDto,
  SetEligibilityConditionsDto,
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
  /** Upcoming terms the student is actually registered for (subset of the above), for conflict checks. */
  listRegisteredUpcomingTermsForStudent(studentId: number): Promise<Result<ExamTermDto[]>>;
  /**
   * Atomically registers the student while the term still has free capacity —
   * the capacity check and the INSERT run under a lock on the term row, so two
   * concurrent registrations for the last seat serialize instead of both
   * passing a stale count check.
   */
  register(termId: number, studentId: number): Promise<Result<ExamRegisterOutcome>>;
  /** Returns `false` when no registration existed. */
  unregister(termId: number, studentId: number): Promise<Result<boolean>>;
  /** Resolves the owning term/subject for an access check before any registration mutation. */
  getRegistrationTermId(registrationId: number): Promise<Result<{ termId: number; subjectId: number }>>;
  assignSlot(registrationId: number, slotAt: Date | null): Promise<Result<ExamRegistrationDto>>;
  listEligibilityConditions(termId: number): Promise<Result<EligibilityConditionDto[]>>;
  /** Replaces the term's whole condition list transactionally and returns the new state. */
  replaceEligibilityConditions(
    termId: number,
    conditions: SetEligibilityConditionsDto["conditions"],
  ): Promise<Result<EligibilityConditionDto[]>>;
  /**
   * Wholesale regenerate: deletes the term's existing seat assignments and inserts a fresh
   * set for its currently-registered students (ordered by lastName/firstName, seatNumber 1..N)
   * in one transaction — idempotent, safe to call again after new registrations.
   */
  generateSeating(termId: number): Promise<Result<ExamSeatAssignmentDto[]>>;
  getSeating(termId: number): Promise<Result<ExamSeatAssignmentDto[]>>;
}
