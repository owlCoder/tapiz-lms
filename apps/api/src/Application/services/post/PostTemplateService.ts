import type { IPostTemplateRepository } from "../../../Domain/repositories/post/IPostTemplateRepository";
import type { IPostTemplateService } from "../../../Domain/services/post/IPostTemplateService";
import type { PostTemplate } from "../../../Domain/models/PostTemplate";
import type { CreatePostTemplateDto, UpdatePostTemplateDto } from "../../../Domain/dto/posts/PostTemplateDto";
import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class PostTemplateService implements IPostTemplateService {
  constructor(private readonly repo: IPostTemplateRepository) {}

  list(assistantId: number): Promise<Result<PostTemplate[]>> {
    return this.repo.listByAssistant(assistantId);
  }

  create(assistantId: number, dto: CreatePostTemplateDto): Promise<Result<PostTemplate>> {
    return this.repo.create(assistantId, {
      name: dto.name.trim(),
      title: dto.title?.trim() ?? "",
      content: dto.content,
    });
  }

  update(id: number, assistantId: number, dto: UpdatePostTemplateDto): Promise<Result<PostTemplate>> {
    const patch: UpdatePostTemplateDto = {};
    if (dto.name    !== undefined) patch.name    = dto.name.trim();
    if (dto.title   !== undefined) patch.title   = dto.title.trim();
    if (dto.content !== undefined) patch.content = dto.content;
    return this.repo.update(id, assistantId, patch);
  }

  async delete(id: number, assistantId: number): Promise<Result<void>> {
    const result = await this.repo.delete(id, assistantId);
    if (!result.ok) return result;
    // Ownership lives in the DELETE predicate, so "nothing deleted" is the only signal that the
    // template was missing or someone else's — surface it instead of reporting a silent success.
    if (!result.value) return ErrCode(MessageCode.POST_TEMPLATE_NOT_FOUND);
    return Ok(undefined);
  }
}
