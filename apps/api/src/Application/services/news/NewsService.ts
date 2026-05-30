import type { INewsService } from "../../../Domain/services/news/INewsService";
import type { INewsRepository } from "../../../Domain/repositories/news/INewsRepository";
import type { Result } from "../../../shared/result";
import { Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import type { NewsPost } from "../../../Domain/models/NewsPost";
import type { CreateNewsPostDto } from "../../../Domain/dto/news/CreateNewsPostDto";
import type { UpdateNewsPostDto } from "../../../Domain/dto/news/UpdateNewsPostDto";

export class NewsService implements INewsService {
  constructor(private readonly repo: INewsRepository) {}

  listAll(): Promise<Result<NewsPost[]>> {
    return this.repo.listAll();
  }

  listPublic(): Promise<Result<NewsPost[]>> {
    return this.repo.listPublic();
  }

  create(authorId: number, dto: CreateNewsPostDto): Promise<Result<NewsPost>> {
    return this.repo.create(authorId, dto);
  }

  update(id: number, dto: UpdateNewsPostDto): Promise<Result<NewsPost>> {
    if (Object.keys(dto).length === 0) {
      return Promise.resolve(Err("Nema izmena za ažuriranje", StatusByCode[ErrorCode.VALIDATION]));
    }
    return this.repo.update(id, dto);
  }

  async delete(id: number): Promise<Result<void>> {
    const deleted = await this.repo.delete(id);
    if (!deleted.ok) return deleted;
    if (!deleted.value) return Err("Vest nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return { ok: true, value: undefined };
  }
}

