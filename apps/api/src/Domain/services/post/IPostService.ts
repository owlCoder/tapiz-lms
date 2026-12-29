import type { SubjectCaller } from "../../../Application/services/shared/SubjectAccessGuard";
import type { Result } from "../../../shared/result";
import type { Post } from "../../models/Post";
import type { PostAttachment } from "../../models/PostAttachment";
import type { PostDetailDto } from "../../dto/posts/PostDetailDto";
import type { PostPage } from "../../repositories/post/IPostRepository";
import type { CreatePostDto } from "../../dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../dto/posts/UpdatePostDto";

export interface IPostService {
  getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number, requesterStudentId: number | null, caller: SubjectCaller): Promise<Result<PostPage>>;
  getById(id: number, requesterStudentId: number | null, caller: SubjectCaller): Promise<Result<PostDetailDto>>;
  create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>>;
  update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>>;
  uploadAttachment(assistantId: number, postId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<PostAttachment>>;
  deleteAttachment(assistantId: number, postId: number, attachmentId: number): Promise<Result<void>>;
  getAttachmentDownloadUrl(attachmentId: number, caller: SubjectCaller): Promise<Result<string>>;
  votePoll(studentId: number, postId: number, optionId: number): Promise<Result<void>>;
}
