import { createHash, randomUUID } from "node:crypto";
import type { IExamRepository } from "../../../Domain/repositories/exam/IExamRepository";
import type { IExamPaperRepository } from "../../../Domain/repositories/exam/IExamPaperRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IExamService } from "../../../Domain/services/exam/IExamService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { IStudentSheetQueryService } from "../../../Domain/services/scoresheet/IStudentSheetQueryService";
import type {
  AssessmentBlueprintDto,
  CreateExamTermDto,
  CreateExamPaperPackageDto,
  EligibilityConditionDto,
  ExamRegistrationDto,
  ExamPaperPackageDto,
  ExamPaperPackageSummaryDto,
  ExamPaperQuestionSnapshot,
  ExamPaperSnapshotInput,
  ExamSeatAssignmentDto,
  ExamTermDto,
  SetEligibilityConditionsDto,
  StudentExamTermDto,
  UpdateExamTermDto,
} from "../../../Domain/dto/exam/ExamDto";
import type { StudentSheetView } from "../../../Domain/dto/scoresheet/ScoreSheetViewDto";
import { compareNumbers } from "../../../Domain/utils/evalFormula";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { buildAssessmentBlueprint, buildExamPaperVariants } from "../../../Domain/services/exam/examPaperAssembly";

/** The moment (un)registration closes: the explicit deadline when set, otherwise the exam start. */
function registrationClosesAt(term: ExamTermDto): Date {
  return term.registrationDeadline ?? term.examAt;
}

/** Assumed exam duration for conflict detection — exam terms only store a start time (`examAt`). */
const EXAM_ASSUMED_DURATION_MINUTES = 120;

function overlaps(aStart: Date, bStart: Date, durationMinutes: number): boolean {
  const durationMs = durationMinutes * 60_000;
  const aEnd = aStart.getTime() + durationMs;
  const bEnd = bStart.getTime() + durationMs;
  return aStart.getTime() < bEnd && bStart.getTime() < aEnd;
}

export class ExamService implements IExamService {
  constructor(
    private readonly repo: IExamRepository,
    private readonly paperRepo: IExamPaperRepository,
    private readonly questionBankRepo: IQuestionBankReadRepository,
    private readonly questionRepo: IQuestionRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
    private readonly studentSheetQuery: IStudentSheetQueryService,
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

  async register(studentId: number, termId: number, confirmConflict = false): Promise<Result<void>> {
    const termResult = await this.repo.getTermById(termId);
    if (!termResult.ok) return termResult;
    const term = termResult.value;

    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, term.subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);

    if (!confirmConflict) {
      const registeredTerms = await this.repo.listRegisteredUpcomingTermsForStudent(studentId);
      if (!registeredTerms.ok) return registeredTerms;
      const conflict = registeredTerms.value.find((other) =>
        overlaps(term.examAt, other.examAt, EXAM_ASSUMED_DURATION_MINUTES),
      );
      if (conflict) {
        return ErrCode(MessageCode.EXAM_TIME_CONFLICT, {
          conflictingTermName: conflict.name,
          conflictingExamAt: conflict.examAt.toISOString(),
        });
      }
    }

    const eligible = await this.checkEligibility(studentId, termId);
    if (!eligible.ok) return eligible;
    if (!eligible.value) return ErrCode(MessageCode.EXAM_ELIGIBILITY_NOT_MET);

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

  async assignSlot(
    assistantId: number,
    termId: number,
    registrationId: number,
    slotAt: Date | null,
  ): Promise<Result<ExamRegistrationDto>> {
    const owner = await this.repo.getRegistrationTermId(registrationId);
    if (!owner.ok) return owner;

    const access = await this.assertAssistantAccess(assistantId, owner.value.subjectId);
    if (!access.ok) return access;

    // Closes an IDOR-shaped edge case: an assistant with access to term A must not be able to
    // mutate a registration under a different term by guessing/URL-editing the registration id.
    if (owner.value.termId !== termId) return ErrCode(MessageCode.EXAM_TERM_NOT_FOUND);

    return this.repo.assignSlot(registrationId, slotAt);
  }

  async listEligibilityConditions(assistantId: number, termId: number): Promise<Result<EligibilityConditionDto[]>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;
    return this.repo.listEligibilityConditions(termId);
  }

  async setEligibilityConditions(
    assistantId: number,
    termId: number,
    dto: SetEligibilityConditionsDto,
  ): Promise<Result<EligibilityConditionDto[]>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;
    return this.repo.replaceEligibilityConditions(termId, dto.conditions);
  }

  async generateSeatingChart(assistantId: number, termId: number): Promise<Result<ExamSeatAssignmentDto[]>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;

    // Never silently truncate: if capacity was lowered after students registered, the assistant
    // must resolve the overbooking (raise maxSeats or drop registrations) before a chart exists.
    if (term.value.maxSeats != null && term.value.registeredCount > term.value.maxSeats) {
      return ErrCode(MessageCode.EXAM_TERM_FULL);
    }

    return this.repo.generateSeating(termId);
  }

  async getSeatingChart(assistantId: number, termId: number): Promise<Result<ExamSeatAssignmentDto[]>> {
    const term = await this.repo.getTermById(termId);
    if (!term.ok) return term;
    const access = await this.assertAssistantAccess(assistantId, term.value.subjectId);
    if (!access.ok) return access;
    return this.repo.getSeating(termId);
  }

  async listPaperPackages(assistantId: number, subjectId: number): Promise<Result<ExamPaperPackageSummaryDto[]>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return this.paperRepo.listBySubject(subjectId);
  }

  async getPaperPackage(assistantId: number, packageId: number): Promise<Result<ExamPaperPackageDto>> {
    const packageResult = await this.paperRepo.getById(packageId);
    if (!packageResult.ok) return packageResult;
    const access = await this.assertAssistantAccess(assistantId, packageResult.value.subjectId);
    if (!access.ok) return access;
    return Ok(this.withBlueprint(packageResult.value));
  }

  async createPaperPackage(
    assistantId: number,
    subjectId: number,
    dto: CreateExamPaperPackageDto,
  ): Promise<Result<ExamPaperPackageDto>> {
    const access = await this.assertAssistantAccess(assistantId, subjectId);
    if (!access.ok) return access;

    if (dto.examTermId != null) {
      const term = await this.repo.getTermById(dto.examTermId);
      if (!term.ok) return term;
      if (term.value.subjectId !== subjectId) return ErrCode(MessageCode.EXAM_TERM_NOT_FOUND);
    }

    const visibleBanks = await this.questionBankRepo.findBySubject(subjectId);
    if (!visibleBanks.ok) return visibleBanks;
    if (!visibleBanks.value.some((bank) => bank.id === dto.bankId)) {
      return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);
    }
    const bankAccess = await this.questionBankRepo.isOwner(dto.bankId, assistantId);
    if (!bankAccess.ok) return bankAccess;
    if (!bankAccess.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);

    const sourceIds = dto.questions.map((question) => question.questionId);
    const questionsResult = await this.questionRepo.findQuestionsByIdsInBank(dto.bankId, sourceIds);
    if (!questionsResult.ok) return questionsResult;
    const questionMap = new Map(questionsResult.value.map((question) => [question.id, question]));
    if (questionMap.size !== sourceIds.length) return ErrCode(MessageCode.QUESTION_NOT_FOUND);

    const snapshots: ExamPaperQuestionSnapshot[] = dto.questions.map((selected, position) => {
      const question = questionMap.get(selected.questionId)!;
      return {
        id: question.id,
        sourceQuestionId: question.id,
        position,
        text: question.text,
        type: question.type,
        points: question.points,
        explanation: question.explanation,
        options: question.options.map((option) => ({
          id: option.id,
          text: option.text,
          isCorrect: option.is_correct,
          position: option.position,
        })),
        outcome: selected.outcome ?? null,
        topic: selected.topic ?? question.tags?.[0]?.name ?? null,
        difficulty: selected.difficulty ?? "unspecified",
      };
    });

    const seed = dto.seed ?? randomUUID();
    const variants = buildExamPaperVariants(snapshots, dto.variantCount, seed);
    const snapshotHash = createHash("sha256").update(JSON.stringify({
      subjectId,
      examTermId: dto.examTermId ?? null,
      title: dto.title,
      bankId: dto.bankId,
      seed,
      variantCount: dto.variantCount,
      questions: snapshots,
      variants,
    })).digest("hex");
    const exportMetadata: ExamPaperSnapshotInput["exportMetadata"] = {
      answerKey: { format: "json", status: "pending", contentHash: snapshotHash, generatedAt: null },
      printPackage: { format: "json", status: "pending", contentHash: snapshotHash, generatedAt: null },
    };

    const created = await this.paperRepo.createSnapshot(assistantId, {
      subjectId,
      examTermId: dto.examTermId ?? null,
      title: dto.title,
      bankId: dto.bankId,
      seed,
      variantCount: dto.variantCount,
      snapshotHash,
      questions: snapshots,
      variants,
      exportMetadata,
    });
    if (!created.ok) return created;
    return Ok(this.withBlueprint(created.value));
  }

  async finalizePaperPackage(assistantId: number, packageId: number): Promise<Result<ExamPaperPackageDto>> {
    const packageResult = await this.paperRepo.getById(packageId);
    if (!packageResult.ok) return packageResult;
    const access = await this.assertAssistantAccess(assistantId, packageResult.value.subjectId);
    if (!access.ok) return access;
    const finalized = await this.paperRepo.finalize(packageId, assistantId);
    if (!finalized.ok) return finalized;
    return Ok(this.withBlueprint(finalized.value));
  }

  async getAssessmentBlueprint(assistantId: number, packageId: number): Promise<Result<AssessmentBlueprintDto>> {
    const packageResult = await this.getPaperPackage(assistantId, packageId);
    if (!packageResult.ok) return packageResult;
    return Ok(packageResult.value.blueprint);
  }

  private withBlueprint(packageDto: ExamPaperPackageDto): ExamPaperPackageDto {
    return {
      ...packageDto,
      blueprint: buildAssessmentBlueprint(packageDto.id, packageDto.subjectId, packageDto.questions),
    };
  }

  /**
   * AND-combines the term's eligibility conditions against the student's computed scoresheet
   * values. No conditions = always eligible. Fail-closed: a student with no row on the sheet or
   * a non-numeric/missing value in the referenced column does not pass the gate.
   */
  private async checkEligibility(studentId: number, termId: number): Promise<Result<boolean>> {
    const conditions = await this.repo.listEligibilityConditions(termId);
    if (!conditions.ok) return conditions;
    if (conditions.value.length === 0) return Ok(true);

    const views = new Map<number, StudentSheetView>();
    for (const sheetId of new Set(conditions.value.map((c) => c.sheetId))) {
      const view = await this.studentSheetQuery.getSheetForStudent(studentId, sheetId);
      if (!view.ok) return view;
      views.set(sheetId, view.value);
    }

    for (const cond of conditions.value) {
      const row = views.get(cond.sheetId)?.row;
      if (!row) return Ok(false);
      const value = parseFloat(row.computedCells[cond.columnId]);
      if (Number.isNaN(value)) return Ok(false);
      if (!compareNumbers(cond.operator, value, cond.thresholdValue)) return Ok(false);
    }
    return Ok(true);
  }
}
