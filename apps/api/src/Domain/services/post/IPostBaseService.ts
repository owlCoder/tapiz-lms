import type { Result } from "@shared/result";
import type { Post } from "@Domain/models/Post";
import type { PostDetailDto } from "@Domain/dto/posts/PostDetailDto";
import type { PostPage } from "@Domain/repositories/post/IPostRepository";
import type { CreatePostDto } from "@Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "@Domain/dto/posts/UpdatePostDto";

export interface IPostBaseService {
  getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>>;
  getById(id: number): Promise<Result<PostDetailDto>>;
  create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>>;
  update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
}
