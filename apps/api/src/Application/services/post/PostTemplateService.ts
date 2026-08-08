import type { IPostTemplateRepository } from "../../../Domain/repositories/post/IPostTemplateRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IPostTemplateService } from "../../../Domain/services/post/IPostTemplateService";
import type { PostTemplate } from "../../../Domain/models/PostTemplate";
import type { CreatePostTemplateDto, UpdatePostTemplateDto } from "../../../Domain/dto/posts/PostTemplateDto";
import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class PostTemplateService implements IPostTemplateService {
  constructor(
    private readonly repo: IPostTemplateRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  list(assistantId: number): Promise<Result<PostTemplate[]>> {
    return this.repo.listByAssistant(assistantId);
  }

  async create(assistantId: number, dto: CreatePostTemplateDto): Promise<Result<PostTemplate>> {
    // Legacy NULL rows stay assistant-global. A supplied subject id is an authorization boundary:
    // checking membership before the insert prevents an assistant from attaching private template
    // content to a subject in another faculty, without probing or exposing that subject's details.
    if (dto.subjectId != null) {
      const access = await this.subjectAssistantRepo.hasAccess(assistantId, dto.subjectId);
      if (!access.ok) return access;
      if (!access.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    }
    return this.repo.create(assistantId, {
      name: dto.name.trim(),
      title: dto.title?.trim() ?? "",
      content: dto.content,
      subjectId: dto.subjectId ?? null,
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
