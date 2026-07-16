import type { Result } from "../../../shared/result";
import type {
  CreateExamTermDto,
  EligibilityConditionDto,
  ExamRegistrationDto,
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
  register(studentId: number, termId: number): Promise<Result<void>>;
  unregister(studentId: number, termId: number): Promise<Result<void>>;
  assignSlot(assistantId: number, termId: number, registrationId: number, slotAt: Date | null): Promise<Result<ExamRegistrationDto>>;
  listEligibilityConditions(assistantId: number, termId: number): Promise<Result<EligibilityConditionDto[]>>;
  setEligibilityConditions(
    assistantId: number,
    termId: number,
    dto: SetEligibilityConditionsDto,
  ): Promise<Result<EligibilityConditionDto[]>>;
}
