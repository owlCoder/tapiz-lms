import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { publishedFlashcardSets, publishedFlashcards, subjects } from "../../db/schema";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { StatusByCode, ErrorCode, MessageCode } from "../../../shared/errorCode";
import type { IPublishedFlashcardSetRepository } from "../../../Domain/repositories/flashcard/IPublishedFlashcardSetRepository";
import type {
  PublishedFlashcardDto,
  PublishedFlashcardInput,
  PublishedFlashcardSetDto,
  StudentPublishedFlashcardSetDto,
} from "../../../Domain/dto/flashcard/PublishedFlashcardDto";

const cardCountSql = sql<number>`(
  SELECT COUNT(*)::int FROM published_flashcards pfc
  WHERE pfc.set_id = "published_flashcard_sets"."id"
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

  async listByAssistant(assistantId: number): Promise<Result<PublishedFlashcardSetDto[]>> {
    try {
      const rows = await this.db
        .select({ set: publishedFlashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(publishedFlashcardSets)
        .innerJoin(subjects, eq(publishedFlashcardSets.subject_id, subjects.id))
        .where(eq(publishedFlashcardSets.assistant_id, assistantId))
        .orderBy(asc(publishedFlashcardSets.name));
      return Ok(rows.map((r) => this.map(r.set, r.subjectName, r.subjectAcademicYear, r.cardCount)));
    } catch {
      return Err("Greška pri učitavanju setova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * `isNotNull(published_at)` is the student-visibility filter. Draft sets must never appear
   * here, so this predicate is the read-side half of the "nothing is exposed until the
   * assistant deliberately publishes" rule.
   */
  async listPublishedBySubject(subjectId: number): Promise<Result<StudentPublishedFlashcardSetDto[]>> {
    try {
      const rows = await this.db
        .select({ set: publishedFlashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(publishedFlashcardSets)
        .innerJoin(subjects, eq(publishedFlashcardSets.subject_id, subjects.id))
        .where(and(
          eq(publishedFlashcardSets.subject_id, subjectId),
          isNotNull(publishedFlashcardSets.published_at),
        ))
        .orderBy(asc(publishedFlashcardSets.name));
      return Ok(rows.map((r) => ({
        id: r.set.id,
        name: r.set.name,
        subjectId: r.set.subject_id,
        subjectName: r.subjectName,
        subjectAcademicYear: r.subjectAcademicYear,
        cardCount: r.cardCount,
        // Non-null by the isNotNull predicate above; the student DTO declares it required
        // because a student can only ever see published sets.
        publishedAt: r.set.published_at!,
      })));
    } catch {
      return Err("Greška pri učitavanju setova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(setId: number): Promise<Result<PublishedFlashcardSetDto | null>> {
    try {
      const [row] = await this.db
        .select({ set: publishedFlashcardSets, subjectName: subjects.name, subjectAcademicYear: subjects.academicYear, cardCount: cardCountSql })
        .from(publishedFlashcardSets)
        .innerJoin(subjects, eq(publishedFlashcardSets.subject_id, subjects.id))
        .where(eq(publishedFlashcardSets.id, setId));
      return Ok(row ? this.map(row.set, row.subjectName, row.subjectAcademicYear, row.cardCount) : null);
    } catch {
      return Err("Greška pri učitavanju seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /** Deliberately narrow: only the three fields the service's gates need, in one read. */
  async findOwnership(setId: number): Promise<Result<{ assistantId: number; subjectId: number; publishedAt: Date | null } | null>> {
    try {
      const [row] = await this.db
        .select({
          assistantId: publishedFlashcardSets.assistant_id,
          subjectId: publishedFlashcardSets.subject_id,
          publishedAt: publishedFlashcardSets.published_at,
        })
        .from(publishedFlashcardSets)
        .where(eq(publishedFlashcardSets.id, setId));
      return Ok(row ?? null);
    } catch {
      return Err("Greška pri proveri vlasništva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createWithCards(
    assistantId: number,
    subjectId: number,
    name: string,
    cards: PublishedFlashcardInput[],
  ): Promise<Result<PublishedFlashcardSetDto>> {
    try {
      const [setRow] = await this.db.insert(publishedFlashcardSets)
        // `published_at` is left at NULL: a new set is a draft until explicitly published.
        .values({ name, subject_id: subjectId, assistant_id: assistantId })
        .returning();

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
    } catch {
      return Err("Greška pri kreiranju seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setPublished(setId: number, publishedAt: Date | null): Promise<Result<PublishedFlashcardSetDto>> {
    try {
      const [row] = await this.db.update(publishedFlashcardSets)
        .set({ published_at: publishedAt, updatedAt: new Date() })
        .where(eq(publishedFlashcardSets.id, setId))
        .returning();
      if (!row) return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      const found = await this.findById(row.id);
      if (!found.ok) return found;
      if (!found.value) return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
      return Ok(found.value);
    } catch {
      return Err("Greška pri izmeni seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(setId: number): Promise<Result<void>> {
    try {
      // Cards go with the set via ON DELETE CASCADE.
      await this.db.delete(publishedFlashcardSets).where(eq(publishedFlashcardSets.id, setId));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju seta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async listCards(setId: number): Promise<Result<PublishedFlashcardDto[]>> {
    try {
      const rows = await this.db
        .select()
        .from(publishedFlashcards)
        .where(eq(publishedFlashcards.set_id, setId))
        .orderBy(asc(publishedFlashcards.position));
      return Ok(rows.map((r) => ({
        id: r.id,
        setId: r.set_id,
        question: r.question,
        answer: r.answer,
        position: r.position,
      })));
    } catch {
      return Err("Greška pri učitavanju kartica", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
