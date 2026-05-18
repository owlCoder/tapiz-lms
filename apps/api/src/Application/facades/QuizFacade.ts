import type { Result } from "../../shared/result";
import type { Quiz } from "../../Domain/models/Quiz";
import type { QuestionBank } from "../../Domain/models/QuestionBank";
import type {
  QuestionBankSummaryDto,
  QuestionBankDetailDto,
  QuestionDetailDto,
  QuestionDrawDto,
  CreateQuestionBankDto,
  UpdateQuestionBankDto,
  CreateQuestionDto,
  UpdateQuestionDto,
} from "../../Domain/dto/knowledge/QuestionBankDto";
import type {
  QuizSummaryDto,
  QuizDetailDto,
  CreateQuizDto,
  UpdateQuizDto,
  QuizAttemptStartDto,
  QuizSubmitDto,
  AttemptResultDto,
  QuizResultsSummaryDto,
} from "../../Domain/dto/knowledge/QuizDto";
import type { IQuizService } from "../../Domain/services/facades/IQuizService";
import type { QuizBaseService } from "../services/knowledge/QuizBaseService";

export class QuizFacade implements IQuizService {
  constructor(private readonly svc: QuizBaseService) {}

  getBanks(subjectId: number): Promise<Result<QuestionBankSummaryDto[]>> {
    return this.svc.getBanks(subjectId);
  }

  getBankDetail(bankId: number): Promise<Result<QuestionBankDetailDto>> {
    return this.svc.getBankDetail(bankId);
  }

  createBank(assistantId: number, subjectId: number, dto: CreateQuestionBankDto): Promise<Result<QuestionBank>> {
    return this.svc.createBank(assistantId, subjectId, dto);
  }

  updateBank(assistantId: number, bankId: number, dto: UpdateQuestionBankDto): Promise<Result<QuestionBank>> {
    return this.svc.updateBank(assistantId, bankId, dto);
  }

  deleteBank(assistantId: number, bankId: number): Promise<Result<void>> {
    return this.svc.deleteBank(assistantId, bankId);
  }

  drawRandomQuestions(bankId: number, count: number): Promise<Result<QuestionDrawDto[]>> {
    return this.svc.drawRandomQuestions(bankId, count);
  }

  addQuestion(assistantId: number, bankId: number, dto: CreateQuestionDto): Promise<Result<QuestionDetailDto>> {
    return this.svc.addQuestion(assistantId, bankId, dto);
  }

  updateQuestion(assistantId: number, bankId: number, questionId: number, dto: UpdateQuestionDto): Promise<Result<QuestionDetailDto>> {
    return this.svc.updateQuestion(assistantId, bankId, questionId, dto);
  }

  deleteQuestion(assistantId: number, bankId: number, questionId: number): Promise<Result<void>> {
    return this.svc.deleteQuestion(assistantId, bankId, questionId);
  }

  getQuizzes(subjectId: number, assistantId?: number): Promise<Result<QuizSummaryDto[]>> {
    return this.svc.getQuizzes(subjectId, assistantId);
  }

  getQuizDetail(quizId: number): Promise<Result<QuizDetailDto>> {
    return this.svc.getQuizDetail(quizId);
  }

  createQuiz(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    return this.svc.createQuiz(assistantId, subjectId, dto);
  }

  updateQuiz(assistantId: number, quizId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    return this.svc.updateQuiz(assistantId, quizId, dto);
  }

  deleteQuiz(assistantId: number, quizId: number): Promise<Result<void>> {
    return this.svc.deleteQuiz(assistantId, quizId);
  }

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    return this.svc.startAttempt(quizId, studentId);
  }

  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> {
    return this.svc.submitAttempt(attemptId, studentId, dto);
  }

  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>> {
    return this.svc.getAttemptResult(attemptId, studentId);
  }

  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    return this.svc.getMyAttempts(quizId, studentId);
  }

  getResults(quizId: number, assistantId: number): Promise<Result<QuizResultsSummaryDto>> {
    return this.svc.getResults(quizId, assistantId);
  }

  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> {
    return this.svc.getAttemptResultForAssistant(attemptId, assistantId);
  }
}
