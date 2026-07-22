import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { IFlashcardSetRepository } from "../../../Domain/repositories/flashcard/IFlashcardSetRepository";
import type { IFlashcardRepository } from "../../../Domain/repositories/flashcard/IFlashcardRepository";
import type { IFlashcardPublicTokenRepository } from "../../../Domain/repositories/flashcard/IFlashcardPublicTokenRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type {
  CreateFlashcardDto,
  CreateFlashcardSetDto,
  FlashcardDto,
  FlashcardSetDto,
  FlashcardShareLinkDto,
  PublicFlashcardSetDto,
  UpdateFlashcardDto,
  UpdateFlashcardSetDto,
} from "../../../Domain/dto/flashcard/FlashcardDto";
import type { IFlashcardService } from "../../../Domain/services/flashcard/IFlashcardService";

export class FlashcardService implements IFlashcardService {
  constructor(
    private readonly setRepo: IFlashcardSetRepository,
    private readonly cardRepo: IFlashcardRepository,
    private readonly tokenRepo: IFlashcardPublicTokenRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
  ) {}

  private async assertOwner(setId: number, studentId: number): Promise<Result<void>> {
    const owner = await this.setRepo.isOwner(setId, studentId);
    if (!owner.ok) return owner;
    if (!owner.value) return ErrCode(MessageCode.FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }

  listMySets(studentId: number): Promise<Result<FlashcardSetDto[]>> {
    return this.setRepo.listByStudent(studentId);
  }

  async createSet(studentId: number, dto: CreateFlashcardSetDto): Promise<Result<FlashcardSetDto>> {
    const enrolled = await this.enrollmentChecker.isStudentEnrolled(studentId, dto.subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    return this.setRepo.create(studentId, { name: dto.name.trim(), subjectId: dto.subjectId });
  }

  async updateSet(studentId: number, setId: number, dto: UpdateFlashcardSetDto): Promise<Result<FlashcardSetDto>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    return this.setRepo.update(setId, dto);
  }

  async deleteSet(studentId: number, setId: number): Promise<Result<void>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    return this.setRepo.delete(setId);
  }

  async listCards(studentId: number, setId: number): Promise<Result<FlashcardDto[]>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    return this.cardRepo.listBySet(setId);
  }

  async addCard(studentId: number, setId: number, dto: CreateFlashcardDto): Promise<Result<FlashcardDto>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    return this.cardRepo.add(setId, dto);
  }

  async updateCard(studentId: number, setId: number, cardId: number, dto: UpdateFlashcardDto): Promise<Result<FlashcardDto>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    return this.cardRepo.update(cardId, setId, dto);
  }

  async deleteCard(studentId: number, setId: number, cardId: number): Promise<Result<void>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    const deleted = await this.cardRepo.delete(cardId, setId);
    if (!deleted.ok) return deleted;
    if (!deleted.value) return ErrCode(MessageCode.FLASHCARD_NOT_FOUND);
    return Ok(undefined);
  }

  async createShareLink(studentId: number, setId: number, expiresAt: Date | null): Promise<Result<FlashcardShareLinkDto>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    const result = await this.tokenRepo.upsert(setId, expiresAt);
    if (!result.ok) return result;
    return Ok({ token: result.value.token, expiresAt: result.value.expiresAt });
  }

  async getShareLink(studentId: number, setId: number): Promise<Result<FlashcardShareLinkDto | null>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    const result = await this.tokenRepo.findBySetId(setId);
    if (!result.ok) return result;
    if (!result.value) return Ok(null);
    return Ok({ token: result.value.token, expiresAt: result.value.expiresAt });
  }

  async revokeShareLink(studentId: number, setId: number): Promise<Result<void>> {
    const access = await this.assertOwner(setId, studentId);
    if (!access.ok) return access;
    return this.tokenRepo.deleteBySetId(setId);
  }

  async getPublicSet(token: string): Promise<Result<PublicFlashcardSetDto>> {
    const tokenResult = await this.tokenRepo.findByToken(token);
    if (!tokenResult.ok) return tokenResult;
    if (!tokenResult.value) return ErrCode(MessageCode.LINK_NOT_FOUND);
    if (tokenResult.value.expiresAt && tokenResult.value.expiresAt < new Date()) {
      return ErrCode(MessageCode.TOKEN_EXPIRED);
    }

    const setResult = await this.setRepo.findById(tokenResult.value.setId);
    if (!setResult.ok) return setResult;
    if (!setResult.value) return ErrCode(MessageCode.FLASHCARD_SET_NOT_FOUND_OR_FORBIDDEN);

    const cardsResult = await this.cardRepo.listBySet(tokenResult.value.setId);
    if (!cardsResult.ok) return cardsResult;

    return Ok({
      name: setResult.value.name,
      subjectName: setResult.value.subjectName,
      cards: cardsResult.value.map((c) => ({ id: c.id, question: c.question, answer: c.answer })),
    });
  }
}
