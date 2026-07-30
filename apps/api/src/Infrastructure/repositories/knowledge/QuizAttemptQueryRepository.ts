import { eq, desc, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizAttempts, attemptAnswers, questions, questionOptions, students } from "../../db/schema";
import type {
  AttemptAnswerResultDto,
  StudentAttemptRowDto,
} from "../../../Domain/dto/knowledge/QuizDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { scoreAnswer } from "./quizAttemptHelpers";
import type { AttemptFocusEvent } from "../../../Domain/dto/knowledge/AttemptFocusEvent";

export class QuizAttemptQueryRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async findAttemptAnswers(attemptId: number): Promise<Result<AttemptAnswerResultDto[]>> {
    try {
      const answers = await this.db.select().from(attemptAnswers).where(eq(attemptAnswers.attempt_id, attemptId));
      const questionIds = [...new Set(answers.map(a => a.question_id))];
      if (questionIds.length === 0) return Ok([]);

      const [qRows, optRows] = await Promise.all([
        this.db.select().from(questions).where(inArray(questions.id, questionIds)),
        this.db.select().from(questionOptions).where(inArray(questionOptions.question_id, questionIds)),
      ]);

      const qMap = new Map(qRows.map(q => [q.id, q]));
      const optsByQ = new Map<number, typeof optRows>();
      for (const o of optRows) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      return Ok(answers.flatMap(a => {
        const q = qMap.get(a.question_id);
        if (!q) return [];
        const opts = optsByQ.get(a.question_id) ?? [];
        const selected = (a.selectedOptions as number[]) ?? [];
        const correctIds = opts.filter(o => o.is_correct).map(o => o.id);
        const { isCorrect, earnedPoints } = scoreAnswer(q.type, q.points, selected, correctIds);
        return { questionId: a.question_id, questionText: q.text, selectedOptions: selected, isCorrect, points: q.points, earnedPoints, explanation: q.explanation };
      }));
    } catch (err) {
      this.logger.error("[QuizAttemptQueryRepository.findAttemptAnswers]", err);
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttemptAnswersBatch(attemptIds: number[]): Promise<Result<Map<number, AttemptAnswerResultDto[]>>> {
    if (attemptIds.length === 0) return Ok(new Map());
    try {
      const answers = await this.db.select().from(attemptAnswers).where(inArray(attemptAnswers.attempt_id, attemptIds));
      const questionIds = [...new Set(answers.map(a => a.question_id))];
      if (questionIds.length === 0) return Ok(new Map());

      const [allQ, allOpts] = await Promise.all([
        this.db.select().from(questions).where(inArray(questions.id, questionIds)),
        this.db.select().from(questionOptions).where(inArray(questionOptions.question_id, questionIds)),
      ]);

      const qMap = new Map(allQ.map(q => [q.id, q]));
      const optsByQ = new Map<number, typeof allOpts>();
      for (const o of allOpts) {
        const list = optsByQ.get(o.question_id) ?? [];
        list.push(o);
        optsByQ.set(o.question_id, list);
      }

      const map = new Map<number, AttemptAnswerResultDto[]>();
      for (const a of answers) {
        const q = qMap.get(a.question_id);
        if (!q) continue;
        const opts = optsByQ.get(a.question_id) ?? [];
        const selected = (a.selectedOptions as number[]) ?? [];
        const correctIds = opts.filter(o => o.is_correct).map(o => o.id);
        const { isCorrect, earnedPoints } = scoreAnswer(q.type, q.points, selected, correctIds);
        const dto: AttemptAnswerResultDto = { questionId: a.question_id, questionText: q.text, selectedOptions: selected, isCorrect, points: q.points, earnedPoints, explanation: q.explanation };
        const list = map.get(a.attempt_id);
        if (list) list.push(dto);
        else map.set(a.attempt_id, [dto]);
      }
      return Ok(map);
    } catch (err) {
      this.logger.error("[QuizAttemptQueryRepository.findAttemptAnswersBatch]", err);
      return Err("Greška pri učitavanju odgovora", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmissions(quizId: number): Promise<Result<StudentAttemptRowDto[]>> {
    try {
      const rows = await this.db
        .select({
          attemptId:      quizAttempts.id,
          studentId:      quizAttempts.student_id,
          score:          quizAttempts.score,
          maxScore:       quizAttempts.maxScore,
          submittedAt:    quizAttempts.submittedAt,
          startedAt:      quizAttempts.startedAt,
          focusLossCount: quizAttempts.focusLossCount,
          focusEvents:    quizAttempts.focusEvents,
          firstName:      students.firstName,
          lastName:       students.lastName,
          indexNumber:    students.indexNumber,
          smer:           students.smer,
          enrollmentYear: students.enrollmentYear,
        })
        .from(students)
        .innerJoin(quizAttempts, eq(quizAttempts.student_id, students.id))
        .where(eq(quizAttempts.quiz_id, quizId))
        .orderBy(desc(quizAttempts.startedAt));

      return Ok(rows.map(r => ({
        attemptId: r.attemptId, studentId: r.studentId,
        studentName: `${r.firstName} ${r.lastName}`,
        indexNumber: String(r.indexNumber), smer: r.smer, enrollmentYear: r.enrollmentYear,
        score: r.score, maxScore: r.maxScore, submittedAt: r.submittedAt, startedAt: r.startedAt,
        // Lockdown (#41). Same projection, no extra query: the whole point of storing these on the
        // attempt row was that reading them costs nothing beyond what this select already does.
        focusLossCount: r.focusLossCount ?? 0,
        focusEvents: (r.focusEvents as AttemptFocusEvent[]) ?? [],
      })));
    } catch (err) {
      this.logger.error("[QuizAttemptQueryRepository.findSubmissions]", err);
      return Err("Greška pri učitavanju predaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
