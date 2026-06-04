import type { DraftContent, DraftDto } from "../../dto/draft/DraftDto";
import type { Result } from "../../../shared/result";

export interface IDraftService {
  save(
    assistantId: number,
    entityType: string,
    entityId: number | null,
    subjectId: number | null,
    content: DraftContent,
  ): Promise<Result<DraftDto>>;
  get(assistantId: number, entityType: string, entityId: number | null): Promise<Result<DraftDto | null>>;
  delete(assistantId: number, entityType: string, entityId: number | null): Promise<Result<void>>;
  list(assistantId: number): Promise<Result<DraftDto[]>>;
}
