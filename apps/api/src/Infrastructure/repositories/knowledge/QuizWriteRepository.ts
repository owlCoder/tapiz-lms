import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { quizzes, quizQuestions } from "../../db/schema";
import { Quiz } from "../../../Domain/models/Quiz";
import type { IQuizWriteRepository } from "../../../Domain/repositories/knowledge/quiz/IQuizWriteRepository";
import type { CreateQuizDto, UpdateQuizDto } from "../../../Domain/dto/knowledge/QuizDto";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { invalidate } from "../../cache/cacheHelper";
import { quizDetailKey, quizQuestionsKey } from "../../cache/quizCacheKeys";

function rowToQuiz(row: typeof quizzes.$inferSelect): Quiz {
  return Object.assign(new Quiz(), row);
}

export class QuizWriteRepository implements IQuizWriteRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async create(assistantId: number, subjectId: number, dto: CreateQuizDto): Promise<Result<Quiz>> {
    try {
      const [row] = await this.db
        .insert(quizzes)
        .values({
          title:            dto.title,
          subject_id:       subjectId,
          assistant_id:     assistantId,
          opensAt:          dto.opensAt ? new Date(dto.opensAt) : null,
          closesAt:         dto.closesAt ? new Date(dto.closesAt) : null,
          durationMinutes:  dto.durationMinutes ?? null,
          maxAttempts:      dto.maxAttempts ?? 1,
          shuffleQuestions: dto.shuffleQuestions ?? false,
          shuffleOptions:   dto.shuffleOptions ?? false,
          showResultsAfter: dto.showResultsAfter ?? "submission",
          showDetailedResults: dto.showDetailedResults ?? true,
          scoreColumnId:    dto.scoreColumnId ?? null,
          penaltyPercent:   dto.penaltyPercent ?? null,
          drawCount:        dto.drawCount ?? null,
          drawMode:         dto.drawMode ?? "fixed",
          isPractice:       dto.isPractice ?? false,
          lockdownMode:     dto.lockdownMode ?? false,
          drawBankId:       dto.drawBankId ?? null,
          drawTagIds:       dto.drawTagIds ?? null,
        })
        .returning();

      if (dto.questionIds && dto.questionIds.length > 0) {
        await this.db.insert(quizQuestions).values(
          dto.questionIds.map((qId, i) => ({ quiz_id: row.id, question_id: qId, position: i }))
        );
      }

      return Ok(rowToQuiz(row));
    } catch (err) {
      this.logger.error("[QuizWriteRepository.create]", err);
      return Err("Greška pri kreiranju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdateQuizDto): Promise<Result<Quiz>> {
    try {
      const values: Partial<typeof quizzes.$inferInsert> = { updatedAt: new Date() };
      if (dto.title            !== undefined) values.title            = dto.title;
      if (dto.opensAt          !== undefined) values.opensAt          = dto.opensAt ? new Date(dto.opensAt) : null;
      if (dto.closesAt         !== undefined) values.closesAt         = dto.closesAt ? new Date(dto.closesAt) : null;
      if (dto.durationMinutes  !== undefined) values.durationMinutes  = dto.durationMinutes;
      if (dto.maxAttempts      !== undefined) values.maxAttempts      = dto.maxAttempts;
      if (dto.shuffleQuestions !== undefined) values.shuffleQuestions = dto.shuffleQuestions;
      if (dto.shuffleOptions   !== undefined) values.shuffleOptions   = dto.shuffleOptions;
      if (dto.showResultsAfter !== undefined) values.showResultsAfter = dto.showResultsAfter;
      if (dto.showDetailedResults !== undefined) values.showDetailedResults = dto.showDetailedResults;
      if (dto.scoreColumnId    !== undefined) values.scoreColumnId    = dto.scoreColumnId;
      if (dto.penaltyPercent   !== undefined) values.penaltyPercent   = dto.penaltyPercent ?? null;
      if (dto.drawCount        !== undefined) values.drawCount        = dto.drawCount;
      if (dto.drawMode         !== undefined) values.drawMode         = dto.drawMode;
      if (dto.isPractice       !== undefined) values.isPractice       = dto.isPractice;
      if (dto.lockdownMode     !== undefined) values.lockdownMode     = dto.lockdownMode;
      if (dto.drawBankId       !== undefined) values.drawBankId       = dto.drawBankId;
      if (dto.drawTagIds       !== undefined) values.drawTagIds       = dto.drawTagIds;

      const [row] = await this.db
        .update(quizzes)
        .set(values)
        .where(and(eq(quizzes.id, id), eq(quizzes.assistant_id, assistantId)))
        .returning();

      if (!row) return ErrCode(MessageCode.QUIZ_NOT_FOUND_OR_FORBIDDEN);

      if (dto.questionIds !== undefined) {
        await this.db.delete(quizQuestions).where(eq(quizQuestions.quiz_id, id));
        if (dto.questionIds.length > 0) {
          await this.db.insert(quizQuestions).values(
            dto.questionIds.map((qId, i) => ({ quiz_id: id, question_id: qId, position: i }))
          );
        }
        await invalidate(quizQuestionsKey(id));
      }
      invalidate(quizDetailKey(id)).catch(() => {});

      return Ok(rowToQuiz(row));
    } catch (err) {
      this.logger.error("[QuizWriteRepository.update]", err);
      return Err("Greška pri ažuriranju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(quizzes)
        .where(and(eq(quizzes.id, id), eq(quizzes.assistant_id, assistantId)));
      await Promise.all([invalidate(quizQuestionsKey(id)), invalidate(quizDetailKey(id))]);
      return Ok((result.rowCount ?? 0) > 0);
    } catch (err) {
      this.logger.error("[QuizWriteRepository.delete]", err);
      return Err("Greška pri brisanju kviza", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
