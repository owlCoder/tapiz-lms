import type { Result } from "../../../shared/result";
import type {
  CreateExamTermDto,
  ExamRegistrationDto,
  ExamTermDto,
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
}
