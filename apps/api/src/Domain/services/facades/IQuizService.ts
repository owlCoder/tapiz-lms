import type { Result } from "../../../shared/result";
import type { Quiz } from "../../models/Quiz";
import type { QuestionBank } from "../../models/QuestionBank";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../dto/knowledge/QuestionBankDto";
import type {
  QuizSummaryDto,
  QuizDetailDto,
  CreateQuizDto,
  UpdateQuizDto,
  QuizAttemptStartDto,
  QuizSubmitDto,
  AttemptResultDto,
  QuizResultsSummaryDto,
} from "../../dto/knowledge/QuizDto";

export interface IQuizService {
  // Banks
  getBanks(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>>;
  getBankDetail(bankId: number): Promise<Result<QuestionBankDetailDto>>;
  createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>>;
  updateBank(assistantId: number, bankId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>>;
  deleteBank(assistantId: number, bankId: number): Promise<Result<void>>;
  drawRandomQuestions(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>>;

  // Questions
  addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>>;
  updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>>;
  deleteQuestion(assistantId: number, bankId: number, questionId: number): Promise<Result<void>>;

  // Quizzes
  getQuizzes(subjectId: number, assistantId?: number): Promise<Result<QuizSummaryDto[]>>;
  getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>>;
  createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>>;
  updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>>;
  deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>>;

  // Attempts (student)
  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>>;
  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>>;
  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>>;
  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>>;

  // Results (assistant)
  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>>;
  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>>;
}
