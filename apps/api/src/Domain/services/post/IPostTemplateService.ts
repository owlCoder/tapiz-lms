import type { Result } from "../../../shared/result";
import type { PostTemplate } from "../../models/PostTemplate";
import type { CreatePostTemplateDto, UpdatePostTemplateDto } from "../../dto/posts/PostTemplateDto";

export interface IPostTemplateService {
  list(assistantId: number): Promise<Result<PostTemplate[]>>;
  create(assistantId: number, dto: CreatePostTemplateDto): Promise<Result<PostTemplate>>;
  update(id: number, assistantId: number, dto: UpdatePostTemplateDto): Promise<Result<PostTemplate>>;
  delete(id: number, assistantId: number): Promise<Result<void>>;
}
