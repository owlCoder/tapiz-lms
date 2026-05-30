import type { Result } from "../../../shared/result";
import type { NewsPost } from "../../models/NewsPost";
import type { CreateNewsPostDto } from "../../dto/news/CreateNewsPostDto";
import type { UpdateNewsPostDto } from "../../dto/news/UpdateNewsPostDto";

export interface INewsRepository {
  listAll(): Promise<Result<NewsPost[]>>;
  listPublic(): Promise<Result<NewsPost[]>>;
  create(authorId: number, dto: CreateNewsPostDto): Promise<Result<NewsPost>>;
  update(id: number, dto: UpdateNewsPostDto): Promise<Result<NewsPost>>;
  delete(id: number): Promise<Result<boolean>>;
}

