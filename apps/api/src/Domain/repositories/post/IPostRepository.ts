import type { Result } from "@shared/result";
import type { Post } from "@Domain/models/Post";
import type { PostDetailDto } from "@Domain/dto/posts/PostDetailDto";
import type { PostSummaryDto } from "@Domain/dto/posts/PostSummaryDto";
import type { CreatePostDto } from "@Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "@Domain/dto/posts/UpdatePostDto";

export interface PostPage {
  data: PostSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}

export interface IPostRepository {
  findBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>>;
  findById(id: number): Promise<Result<PostDetailDto | null>>;
  create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>>;
  update(id: number, assistantId: number, dto: UpdatePostDto): Promise<Result<Post>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
}
