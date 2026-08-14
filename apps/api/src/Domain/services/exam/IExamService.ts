import type { Result } from "../../../shared/result";
import type {
  CreateExamTermDto,
  EligibilityConditionDto,
  ExamRegistrationDto,
  AssessmentBlueprintDto,
  CreateExamPaperPackageDto,
  ExamSeatAssignmentDto,
  ExamPaperPackageDto,
  ExamPaperPackageSummaryDto,
  ExamTermDto,
  SetEligibilityConditionsDto,
  StudentExamTermDto,
  UpdateExamTermDto,
} from "../../dto/exam/ExamDto";

export interface IExamService {
  listTerms(assistantId: number, subjectId: number): Promise<Result<ExamTermDto[]>>;
  createTerm(assistantId: number, subjectId: number, dto: CreateExamTermDto): Promise<Result<ExamTermDto>>;
  updateTerm(assistantId: number, termId: number, dto: UpdateExamTermDto): Promise<Result<ExamTermDto>>;
  deleteTerm(assistantId: number, termId: number): Promise<Result<void>>;
  listRegistrations(assistantId: number, termId: number): Promise<Result<ExamRegistrationDto[]>>;
  listMyTerms(studentId: number): Promise<Result<StudentExamTermDto[]>>;
  /**
   * `confirmConflict: true` skips the overlapping-exam-time check (used when the student has
   * already been warned by the client and chose to register anyway).
   */
  register(studentId: number, termId: number, confirmConflict?: boolean): Promise<Result<void>>;
  unregister(studentId: number, termId: number): Promise<Result<void>>;
  assignSlot(assistantId: number, termId: number, registrationId: number, slotAt: Date | null): Promise<Result<ExamRegistrationDto>>;
  listEligibilityConditions(assistantId: number, termId: number): Promise<Result<EligibilityConditionDto[]>>;
  setEligibilityConditions(
    assistantId: number,
    termId: number,
    dto: SetEligibilityConditionsDto,
  ): Promise<Result<EligibilityConditionDto[]>>;
  /** Fails with EXAM_TERM_FULL if registeredCount exceeds maxSeats — never silently truncates. */
  generateSeatingChart(assistantId: number, termId: number): Promise<Result<ExamSeatAssignmentDto[]>>;
  getSeatingChart(assistantId: number, termId: number): Promise<Result<ExamSeatAssignmentDto[]>>;
  listPaperPackages(assistantId: number, subjectId: number): Promise<Result<ExamPaperPackageSummaryDto[]>>;
  getPaperPackage(assistantId: number, packageId: number): Promise<Result<ExamPaperPackageDto>>;
  createPaperPackage(
    assistantId: number,
    subjectId: number,
    dto: CreateExamPaperPackageDto,
  ): Promise<Result<ExamPaperPackageDto>>;
  finalizePaperPackage(assistantId: number, packageId: number): Promise<Result<ExamPaperPackageDto>>;
  getAssessmentBlueprint(assistantId: number, packageId: number): Promise<Result<AssessmentBlueprintDto>>;
}
