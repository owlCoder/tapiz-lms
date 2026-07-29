import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IPublishedFlashcardSetRepository } from "../../../Domain/repositories/flashcard/IPublishedFlashcardSetRepository";
import type { IQuestionBankReadRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionBankReadRepository";
import type { IQuestionRepository } from "../../../Domain/repositories/knowledge/bank/IQuestionRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { QuestionDetailDto } from "../../../Domain/dto/knowledge/QuestionBankDto";
import type {
  PublishFromBankDto,
  PublishedFlashcardDto,
  PublishedFlashcardInput,
  PublishedFlashcardSetDto,
  StudentPublishedFlashcardSetDto,
} from "../../../Domain/dto/flashcard/PublishedFlashcardDto";
import type { IPublishedFlashcardService } from "../../../Domain/services/flashcard/IPublishedFlashcardService";

/**
 * How many bank questions may be turned into one published set.
 *
 * 200 is a product cap, not a database one. Publishing is a human curation step -- an
 * assistant picks the questions worth studying -- so a set large enough to be effectively
 * "the whole bank" defeats the purpose of the design and edges back toward the bulk
 * answer-key exposure this feature exists to avoid. It also bounds the single bulk INSERT
 * and the single `findQuestionsByIdsInBank` read, keeping this off the list of endpoints that can
 * hold a serverless DB connection open for an unbounded time. Well under the neighbouring
 * bank-import cap of 500, deliberately.
 */
export const MAX_PUBLISHED_QUESTIONS = 200;

/**
 * Assistant-curated flashcards published to a subject's students (proposal #54).
 *
 * The security rule this class exists to enforce: question banks hold correct answers, and
 * `QuestionBankService.assertOwnsBank` keeps students out of them to prevent pre-exam
 * exfiltration. Students therefore never read a bank. They read only the snapshotted text an
 * assistant deliberately selected and published, through `publishedFlashcardSets`, which is a
 * physically separate table from the students' own `flashcardSets`.
 *
 * Two invariants, both enforced here and not in any route:
 *   - a student can never mutate a published set (no student method mutates anything);
 *   - an assistant can never read a student's private set (this class never touches
 *     `flashcardSets` at all).
 *
 * Every caller id arrives as an argument sourced from the JWT `sub`. Nothing in this class
 * reads an owner id out of a DTO, so a forged `assistantId`/`studentId` in a request body has
 * nowhere to land.
 */
export class PublishedFlashcardService implements IPublishedFlashcardService {
  constructor(
    private readonly setRepo: IPublishedFlashcardSetRepository,
    private readonly bankReadRepo: IQuestionBankReadRepository,
    private readonly questionRepo: IQuestionRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
  ) {}

  /**
   * The single assistant-side gate. Resolves the set's real owner from the database and
   * compares it against the token's assistant id; a set the caller does not own is reported
   * exactly like a set that does not exist, so ids are not enumerable.
   */
  private async assertOwnsSet(
    setId: number,
    assistantId: number,
  ): Promise<Result<{ assistantId: number; subjectId: number; publishedAt: Date | null }>> {
    const ownership = await this.setRepo.findOwnership(setId);
    if (!ownership.ok) return ownership;
    if (!ownership.value || ownership.value.assistantId !== assistantId) {
      return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
    }
    return Ok(ownership.value);
  }

  /**
   * Turns a bank question into a card. The prompt is the question text; the back is its
   * correct option(s) -- which is precisely the answer-key material that must not leave the
   * bank except through this deliberate publish step.
   */
  private toCard(question: QuestionDetailDto): PublishedFlashcardInput {
    const correct = question.options.filter((o) => o.is_correct).map((o) => o.text);
    // An explanation is the better study answer when the assistant wrote one; fall back to
    // the correct options, and finally to the explanation-less no-options case (e.g. a
    // question whose options were removed), which still yields a usable prompt-only card.
    const answer = question.explanation?.trim()
      || correct.join(", ")
      || "";
    return { question: question.text, answer };
  }

  // ── Assistant surface ──────────────────────────────────────────────────────

  listMySets(assistantId: number): Promise<Result<PublishedFlashcardSetDto[]>> {
    return this.setRepo.listByAssistant(assistantId);
  }

  async publishFromBank(
    assistantId: number,
    bankId: number,
    dto: PublishFromBankDto,
  ): Promise<Result<PublishedFlashcardSetDto>> {
    if (dto.questionIds.length === 0) {
      return ErrCode(MessageCode.PUBLISHED_FLASHCARD_NO_QUESTIONS);
    }
    if (dto.questionIds.length > MAX_PUBLISHED_QUESTIONS) {
      return ErrCode(MessageCode.MAX_PUBLISHED_FLASHCARDS_EXCEEDED);
    }

    // Gate 1: the caller owns the bank the questions come from. Same check
    // `QuestionBankService` makes before returning question text anywhere else.
    const owner = await this.bankReadRepo.isOwner(bankId, assistantId);
    if (!owner.ok) return owner;
    if (!owner.value) return ErrCode(MessageCode.QUESTION_BANK_NOT_FOUND_OR_FORBIDDEN);

    // Gate 2: the caller may publish to the target subject. Without this, an assistant could
    // own a bank and push its answers to a subject's students they have no relationship with.
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    /*
     * ONE query for every requested question, never one per id -- and deliberately the
     * bank-SCOPED variant. Gate 1 only proves the caller owns the bank named in the URL; it
     * says nothing about the ids in the body. Reading them unscoped would let a caller who
     * owns bank A pass ids from bank B and get another assistant's answer key back in the
     * response. `QuestionDetailDto` carries no `bank_id`, so this cannot be re-checked in
     * application code after the fact; the `bank_id` predicate in SQL is the boundary.
     * Foreign ids are silently dropped rather than reported, so the endpoint cannot be used
     * to probe which ids exist in banks the caller does not own.
     */
    const questions = await this.questionRepo.findQuestionsByIdsInBank(bankId, dto.questionIds);
    if (!questions.ok) return questions;
    if (questions.value.length === 0) {
      return ErrCode(MessageCode.PUBLISHED_FLASHCARD_NO_QUESTIONS);
    }
    const fromOwnedBank = questions.value;

    // Created as a draft (`published_at` NULL). Students see nothing until the assistant
    // publishes, so a mis-click while curating cannot leak anything.
    return this.setRepo.createWithCards(
      assistantId,
      dto.subjectId,
      dto.name.trim(),
      fromOwnedBank.map((q) => this.toCard(q)),
    );
  }

  async setPublished(assistantId: number, setId: number, published: boolean): Promise<Result<PublishedFlashcardSetDto>> {
    const owned = await this.assertOwnsSet(setId, assistantId);
    if (!owned.ok) return owned;
    // Unpublishing is a real retraction: the read path filters on `published_at IS NOT NULL`,
    // so clearing it removes the set from every student's view immediately.
    return this.setRepo.setPublished(setId, published ? new Date() : null);
  }

  async deleteSet(assistantId: number, setId: number): Promise<Result<void>> {
    const owned = await this.assertOwnsSet(setId, assistantId);
    if (!owned.ok) return owned;
    return this.setRepo.delete(setId);
  }

  async listCardsAsAssistant(assistantId: number, setId: number): Promise<Result<PublishedFlashcardDto[]>> {
    const owned = await this.assertOwnsSet(setId, assistantId);
    if (!owned.ok) return owned;
    return this.setRepo.listCards(setId);
  }

  // ── Student surface: reads only, and only what was published ───────────────

  async listForSubject(studentId: number, subjectId: number): Promise<Result<StudentPublishedFlashcardSetDto[]>> {
    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    return this.setRepo.listPublishedBySubject(subjectId);
  }

  async listCardsAsStudent(studentId: number, setId: number): Promise<Result<PublishedFlashcardDto[]>> {
    const ownership = await this.setRepo.findOwnership(setId);
    if (!ownership.ok) return ownership;
    // Draft sets are indistinguishable from missing ones for a student: the same error covers
    // "no such set", "not published yet" and "not your subject", so none of the three is
    // detectable by probing.
    if (!ownership.value || ownership.value.publishedAt === null) {
      return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
    }

    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, ownership.value.subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.PUBLISHED_FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);

    return this.setRepo.listCards(setId);
  }
}
