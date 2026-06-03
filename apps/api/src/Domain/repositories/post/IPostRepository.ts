import type { Result } from "../../../shared/result";
import type { Post } from "../../models/Post";
import type { PostDetailDto } from "../../dto/posts/PostDetailDto";
import type { PostSummaryDto } from "../../dto/posts/PostSummaryDto";
import type { CreatePostDto } from "../../dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../dto/posts/UpdatePostDto";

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
  schedule(id: number, assistantId: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>>;
}
