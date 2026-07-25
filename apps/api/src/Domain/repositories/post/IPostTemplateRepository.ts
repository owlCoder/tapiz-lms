import type { Result } from "../../../shared/result";
import type { PostTemplate } from "../../models/PostTemplate";
import type { CreatePostTemplateDto, UpdatePostTemplateDto } from "../../dto/posts/PostTemplateDto";

export interface IPostTemplateRepository {
  listByAssistant(assistantId: number): Promise<Result<PostTemplate[]>>;
  create(assistantId: number, dto: CreatePostTemplateDto): Promise<Result<PostTemplate>>;
  /** Scoped by assistantId, so one assistant can never patch another's template. */
  update(id: number, assistantId: number, dto: UpdatePostTemplateDto): Promise<Result<PostTemplate>>;
  /** Resolves false when nothing matched (wrong id, or the template belongs to someone else). */
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
}
