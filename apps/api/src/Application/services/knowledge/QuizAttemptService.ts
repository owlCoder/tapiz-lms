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
import type { QuizAttemptStartDto, QuizSubmitDto, AttemptResultDto, AttemptStudentScope } from "../../../Domain/dto/knowledge/QuizDto";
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

  saveDraft(scope: AttemptStudentScope, answers: Record<number, number[]>): Promise<Result<void>> {
    return this.startService.saveDraft(scope, answers);
  }
  recordFocusEvents(scope: AttemptStudentScope, events: Array<{ kind: AttemptFocusEventKind; awayMs?: number | null }>): Promise<Result<void>> {
    return this.startService.recordFocusEvents(scope, events);
  }

  submitAttempt(scope: AttemptStudentScope, dto: QuizSubmitDto): Promise<Result<AttemptResultDto>> {
    return this.scoreService.submitAttempt(scope, dto);
  }

  getAttemptResult(scope: AttemptStudentScope): Promise<Result<AttemptResultDto>> {
    return this.scoreService.getAttemptResult(scope);
  }

  getMyAttempts(quizId: number, studentId: number): Promise<Result<AttemptResultDto[]>> {
    return this.scoreService.getMyAttempts(quizId, studentId);
  }

  getAttemptResultForAssistant(attemptId: number, assistantId: number): Promise<Result<AttemptResultDto>> {
    return this.scoreService.getAttemptResultForAssistant(attemptId, assistantId);
  }
}
