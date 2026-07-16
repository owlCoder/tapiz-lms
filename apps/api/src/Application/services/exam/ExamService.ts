import type { IExamRepository } from "../../../Domain/repositories/exam/IExamRepository";
import type { IExamService } from "../../../Domain/services/exam/IExamService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type {
  CreateExamTermDto,
  ExamRegistrationDto,
  ExamTermDto,
  StudentExamTermDto,
  UpdateExamTermDto,
} from "../../../Domain/dto/exam/ExamDto";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

/** The moment (un)registration closes: the explicit deadline when set, otherwise the exam start. */
function registrationClosesAt(term: ExamTermDto): Date {
  return term.registrationDeadline ?? term.examAt;
}

export class ExamService implements IExamService {
  constructor(
    private readonly repo: IExamRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
  ) {}

  private async assertAssistantAccess(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    return Ok(undefined);
  }

  async listTerms(assistantId: number, subjectId: number): Promise<Result<ExamTermDto[]>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.repo.listTermsBySubject(subjectId);
  }

  async createTerm(assistantId: number, subjectId: number, dto: CreateExamTermDto): Promise<Result<ExamTermDto>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.repo.createTerm(subjectId, assistantId, dto);
  }

  async updateTerm(assistantId: number, termId: number, dto: UpdateExamTermDto): Promise<Result<ExamTermDto>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;
    return this.repo.updateTerm(termId, dto);
  }

  async deleteTerm(assistantId: number, termId: number): Promise<Result<void>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;
    return this.repo.deleteTerm(termId);
  }

  async listRegistrations(assistantId: number, termId: number): Promise<Result<ExamRegistrationDto[]>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;
    return this.repo.listRegistrations(termId);
  }

  listMyTerms(studentId: number): Promise<Result<StudentExamTermDto[]>> {
    return this.repo.listUpcomingTermsForStudent(studentId);
  }

  async register(studentId: number, termId: number): Promise<Result<void>> {
    const termResult = await this.repo.getTermById(termId);
    if (!termResult.ok) return termResult;
    const term = termResult.value;

    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, term.subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);

    if (registrationClosesAt(term) <= new Date()) return ErrCode(MessageCode.EXAM_REGISTRATION_CLOSED);
    // Fast-fail on an obviously full term; the authoritative capacity check runs
    // atomically inside repo.register (term row locked), so a stale count here can't oversell.
    if (term.maxSeats != null && term.registeredCount >= term.maxSeats) return ErrCode(MessageCode.EXAM_TERM_FULL);

    const outcome = await this.repo.register(termId, studentId);
    if (!outcome.ok) return outcome;
    if (outcome.value === "duplicate") return ErrCode(MessageCode.EXAM_ALREADY_REGISTERED);
    if (outcome.value === "full") return ErrCode(MessageCode.EXAM_TERM_FULL);
    return Ok(undefined);
  }

  async unregister(studentId: number, termId: number): Promise<Result<void>> {
    const termResult = await this.repo.getTermById(termId);
    if (!termResult.ok) return termResult;

    if (registrationClosesAt(termResult.value) <= new Date()) return ErrCode(MessageCode.EXAM_REGISTRATION_CLOSED);

    const removed = await this.repo.unregister(termId, studentId);
    if (!removed.ok) return removed;
    if (!removed.value) return ErrCode(MessageCode.EXAM_NOT_REGISTERED);
    return Ok(undefined);
  }
}
