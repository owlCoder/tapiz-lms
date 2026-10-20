import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { publishedFlashcardSets, publishedFlashcards, subjects } from "../../db/schema";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import type { IPublishedFlashcardSetRepository } from "../../../Domain/repositories/flashcard/IPublishedFlashcardSetRepository";
import type {
  PublishedFlashcardDto,
  PublishedFlashcardInput,
  PublishedFlashcardSetDto,
  StudentPublishedFlashcardSetDto,
} from "../../../Domain/dto/flashcard/PublishedFlashcardDto";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

const cardCountSql = sql<number>`(
  SELECT COUNT(*) FROM published_flashcards pfc
  WHERE pfc.set_id = ${publishedFlashcardSets.id}
)`;

export class PublishedFlashcardSetRepository implements IPublishedFlashcardSetRepository {
  constructor(private readonly db: Db) {}

  private map(
    row: typeof publishedFlashcardSets.$inferSelect,
    subjectName: string,
    subjectAcademicYear: string,
    cardCount: number,
  ): PublishedFlashcardSetDto {
    return {
      id: row.id,
      name: row.name,
      subjectId: row.subject_id,
      subjectName,
      subjectAcademicYear,
      assistantId: row.assistant_id,
      cardCount,
      publishedAt: row.published_at,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  listByAssistant(assistantId: number): Promise<Result<PublishedFlashcardSetDto[]>> {
    return repoTry("PublishedFlashcardSetRepository.listByAssistant", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ set: publishedFlashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(publishedFlashcardSets)
        .innerJoin(subjects, eq(publishedFlashcardSets.subject_id, subjects.id))
        .where(eq(publishedFlashcardSets.assistant_id, assistantId))
        .orderBy(asc(publishedFlashcardSets.name));
      return rows.map((r) => this.map(r.set, r.subjectName, r.subjectAcademicYear, r.cardCount));
    });
  }

  /**
   * `isNotNull(published_at)` is the student-visibility filter. Draft sets must never appear
   * here, so this predicate is the read-side half of the "nothing is exposed until the
   * assistant deliberately publishes" rule.
   */
  listPublishedBySubject(subjectId: number): Promise<Result<StudentPublishedFlashcardSetDto[]>> {
    return repoTry("PublishedFlashcardSetRepository.listPublishedBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ set: publishedFlashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(publishedFlashcardSets)
        .innerJoin(subjects, eq(publishedFlashcardSets.subject_id, subjects.id))
        .where(and(
          eq(publishedFlashcardSets.subject_id, subjectId),
          isNotNull(publishedFlashcardSets.published_at),
        ))
        .orderBy(asc(publishedFlashcardSets.name));
      return rows.map((r) => ({
        id: r.set.id,
        name: r.set.name,
        subjectId: r.set.subject_id,
        subjectName: r.subjectName,
        subjectAcademicYear: r.subjectAcademicYear,
        cardCount: r.cardCount,
        // Non-null by the isNotNull predicate above; the student DTO declares it required
        // because a student can only ever see published sets.
        publishedAt: r.set.published_at!,
      }));
    });
  }

  findById(setId: number): Promise<Result<PublishedFlashcardSetDto | null>> {
    return repoTry("PublishedFlashcardSetRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({ set: publishedFlashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(publishedFlashcardSets)
        .innerJoin(subjects, eq(publishedFlashcardSets.subject_id, subjects.id))
        .where(eq(publishedFlashcardSets.id, setId));
      return row ? this.map(row.set, row.subjectName, row.subjectAcademicYear, row.cardCount) : null;
    });
  }

  /** Deliberately narrow: only the three fields the service's gates need, in one read. */
  findOwnership(setId: number): Promise<Result<{ assistantId: number; subjectId: number; publishedAt: Date | null } | null>> {
    return repoTry("PublishedFlashcardSetRepository.findOwnership", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db
        .select({
          assistantId: publishedFlashcardSets.assistant_id,
          subjectId: publishedFlashcardSets.subject_id,
          publishedAt: publishedFlashcardSets.published_at,
        })
        .from(publishedFlashcardSets)
        .where(eq(publishedFlashcardSets.id, setId));
      return row ?? null;
    });
  }

  async createWithCards(
    assistantId: number,
    subjectId: number,
    name: string,
    cards: PublishedFlashcardInput[],
  ): Promise<Result<PublishedFlashcardSetDto>> {
    try {
      const setRow = await insertAndReturn(this.db, publishedFlashcardSets,
        // `published_at` is left at NULL: a new set is a draft until explicitly published.
        { name, subject_id: subjectId, assistant_id: assistantId });

      if (cards.length > 0) {
        // ONE bulk insert for every card, never one statement per card -- this runs on a
        // serverless invocation holding a single pooled connection.
        await this.db.insert(publishedFlashcards).values(
          cards.map((card, i) => ({
            set_id: setRow.id,
            question: card.question,
            answer: card.answer,
            position: i,
          })),
        );
      }

      const found = await this.findById(setRow.id);
      if (!found.ok) return found;
      if (!found.value) return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      return Ok(found.value);
    } catch (e) {
      getAppLogger().error("[PublishedFlashcardSetRepository.createWithCards]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  setPublished(setId: number, publishedAt: Date | null): Promise<Result<PublishedFlashcardSetDto>> {
    return repoTry("PublishedFlashcardSetRepository.setPublished", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await updateAndReturn(this.db, publishedFlashcardSets,
        { published_at: publishedAt, updatedAt: new Date() }, eq(publishedFlashcardSets.id, setId));
      if (!row) return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      const found = await this.findById(row.id);
      if (!found.ok) return found;
      if (!found.value) return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      return found.value;
    });
  }

  delete(setId: number): Promise<Result<void>> {
    return repoTry("PublishedFlashcardSetRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      // Cards go with the set via ON DELETE CASCADE.
      await this.db.delete(publishedFlashcardSets).where(eq(publishedFlashcardSets.id, setId));
      return;
    });
  }

  listCards(setId: number): Promise<Result<PublishedFlashcardDto[]>> {
    return repoTry("PublishedFlashcardSetRepository.listCards", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select()
        .from(publishedFlashcards)
        .where(eq(publishedFlashcards.set_id, setId))
        .orderBy(asc(publishedFlashcards.position));
      return rows.map((r) => ({
        id: r.id,
        setId: r.set_id,
        question: r.question,
        answer: r.answer,
        position: r.position,
      }));
    });
  }
}
