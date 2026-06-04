import type { DraftContent, DraftDto } from "../../dto/draft/DraftDto";
import type { Result } from "../../../shared/result";

export interface IDraftRepository {
  upsert(
    assistantId: number,
    entityType: string,
    entityId: number | null,
    subjectId: number | null,
    content: DraftContent,
  ): Promise<Result<DraftDto>>;
  findOne(assistantId: number, entityType: string, entityId: number | null): Promise<Result<DraftDto | null>>;
  delete(assistantId: number, entityType: string, entityId: number | null): Promise<Result<void>>;
  listForAssistant(assistantId: number): Promise<Result<DraftDto[]>>;
}
