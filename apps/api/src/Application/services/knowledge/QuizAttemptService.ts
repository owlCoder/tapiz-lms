import type { Result } from "../../../shared/result";
import type { AttemptFocusEventKind } from "../../../Domain/dto/knowledge/AttemptFocusEvent";
import type { IQuizReadRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizReadRepository";
import type { IQuizAttemptRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizAttemptRepository";
import type { IScoreColumnRepository } from "../../../Domain/repositories/scoresheet/IScoreColumnRepository";
import type { IScoreRowRepository } from "../../../Domain/repositories/scoresheet/IScoreRowRepository";
import type { IScoreCellRepository } from "../../../Domain/repositories/scoresheet/IScoreCellRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { IQuizTeamWindowRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizTeamWindowRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto } from "../../../Domain/dto/knowledge/QuizDto";
import type { IQuizAttemptService } from "../../../Domain/services/knowledge/IQuizAttemptService";
import { QuizAttemptStartService } from "./QuizAttemptStartService";
import { QuizAttemptScoreService } from "./QuizAttemptScoreService";

export class QuizAttemptService implements IQuizAttemptService {
  private readonly startService: QuizAttemptStartService;
  private readonly scoreService: QuizAttemptScoreService;

  constructor(
    quizReadRepo: IQuizReadRepository,
    quizAttemptRepo: IQuizAttemptRepository,
    scoreColumnRepo: IScoreColumnRepository,
    scoreRowRepo: IScoreRowRepository,
    scoreCellRepo: IScoreCellRepository,
    questionRepo: IQuestionRepository,
    /** Enrollment gate for quiz start — see the start service. */
    enrollmentChecker: IEnrollmentChecker,
    /** Per-team availability windows (#52). Optional for the same reason as in the start service. */
    windowRepo?: IQuizTeamWindowRepository,
  ) {
    this.startService = new QuizAttemptStartService(
      quizReadRepo, quizAttemptRepo, questionRepo, enrollmentChecker, windowRepo,
    );
    this.scoreService = new QuizAttemptScoreService(
      quizReadRepo,
      quizAttemptRepo,
      scoreColumnRepo,
      scoreRowRepo,
      scoreCellRepo,
      this.startService,
    );
  }

  startAttempt(quizId: number, studentId: number): Promise<Result<QuizAttemptStartDto>> {
    return this.startService.startAttempt(quizId, studentId);
  }

  saveDraft(attemptId: number, studentId: number, answers: Record<number, number[]>): Promise<Result<void>> {
    return this.startService.saveDraft(attemptId, studentId, answers);
  }
  recordFocusEvents(attemptId: number, studentId: number, events: Array<{ kind: AttemptFocusEventKind; awayMs?: number | null }>): Promise<Result<void>> {
    return this.startService.recordFocusEvents(attemptId, studentId, events);
  }

  submitAttempt(attemptId: number, studentId: number, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> {
    return this.scoreService.submitAttempt(attemptId, studentId, dto);
  }

  getAttemptResult(attemptId: number, studentId: number): Promise<Result<AttemptResultDto>> {
    return this.scoreService.getAttemptResult(attemptId, studentId);
  }

  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    return this.scoreService.getMyAttempts(quizId, studentId);
  }

  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> {
    return this.scoreService.getAttemptResultForAssistant(attemptId, assistantId);
  }
}
