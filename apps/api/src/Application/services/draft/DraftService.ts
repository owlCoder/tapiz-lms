import type { DraftContent, DraftDto } from "../../../Domain/dto/draft/DraftDto";
import type { IDraftRepository } from "../../../Domain/repositories/draft/IDraftRepository";
import type { IDraftService } from "../../../Domain/services/draft/IDraftService";
import type { Result } from "../../../shared/result";

export class DraftService implements IDraftService {
  constructor(private readonly draftRepo: IDraftRepository) {}

  save(
    assistantId: number,
    entityType: string,
    entityId: number | null,
    subjectId: number | null,
    content: DraftContent,
  ): Promise<Result<DraftDto>> {
    return this.draftRepo.upsert(assistantId, entityType, entityId, subjectId, content);
  }

  get(
    assistantId: number,
    entityType: string,
    entityId: number | null,
  ): Promise<Result<DraftDto | null>> {
    return this.draftRepo.findOne(assistantId, entityType, entityId);
  }

  delete(
    assistantId: number,
    entityType: string,
    entityId: number | null,
  ): Promise<Result<void>> {
    return this.draftRepo.delete(assistantId, entityType, entityId);
  }

  list(assistantId: number): Promise<Result<DraftDto[]>> {
    return this.draftRepo.listForAssistant(assistantId);
  }
}
