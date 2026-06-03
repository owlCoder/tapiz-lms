import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Post } from "../../../Domain/models/Post";
import type { PostDetailDto } from "../../../Domain/dto/posts/PostDetailDto";
import type { PostPage } from "../../../Domain/repositories/post/IPostRepository";
import type { CreatePostDto } from "../../../Domain/dto/posts/CreatePostDto";
import type { UpdatePostDto } from "../../../Domain/dto/posts/UpdatePostDto";
import type { IPostRepository } from "../../../Domain/repositories/post/IPostRepository";
import type { IPostBaseService } from "../../../Domain/services/post/IPostBaseService";

export class PostBaseService implements IPostBaseService {
  constructor(private readonly postRepo: IPostRepository) {}

  getBySubject(subjectId: number, publishedOnly: boolean, page: number, limit: number): Promise<Result<PostPage>> {
    return this.postRepo.findBySubject(subjectId, publishedOnly, page, limit);
  }

  async getById(id: number): Promise<Result<PostDetailDto>> {
    const result = await this.postRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return Err("Objava nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async create(assistantId: number, subjectId: number, dto: CreatePostDto): Promise<Result<Post>> {
    if (dto.publishAt && dto.expiresAt && dto.expiresAt <= dto.publishAt) {
      return Err("Datum isteka mora biti posle datuma objave", 400);
    }

    return this.postRepo.create(assistantId, subjectId, {
      title:              dto.title.trim(),
      content:            dto.content.trim(),
      isPublished:        dto.isPublished        ?? false,
      publishAt:          dto.publishAt          ?? null,
      expiresAt:          dto.expiresAt          ?? null,
      lockAfter:          dto.lockAfter          ?? null,
      notifyOnPublish:    dto.notifyOnPublish    ?? false,
      publishToAllGroups: dto.publishToAllGroups ?? false,
    });
  }

  async update(assistantId: number, id: number, dto: UpdatePostDto): Promise<Result<Post>> {
    const ownerResult = await this.postRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    const currentResult = await this.postRepo.findById(id);
    if (!currentResult.ok) return currentResult;
    if (!currentResult.value) return Err("Objava nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);

    const patch: UpdatePostDto = {};
    if (dto.title              !== undefined) patch.title              = dto.title.trim();
    if (dto.content            !== undefined) patch.content            = dto.content.trim();
    if (dto.isPublished        !== undefined) patch.isPublished        = dto.isPublished;
    if (dto.publishAt          !== undefined) patch.publishAt          = dto.publishAt;
    if (dto.expiresAt          !== undefined) patch.expiresAt          = dto.expiresAt;
    if (dto.lockAfter          !== undefined) patch.lockAfter          = dto.lockAfter;
    if (dto.notifyOnPublish    !== undefined) patch.notifyOnPublish    = dto.notifyOnPublish;
    if (dto.publishToAllGroups !== undefined) patch.publishToAllGroups = dto.publishToAllGroups;

    const nextPublishAt = patch.publishAt !== undefined ? patch.publishAt : currentResult.value.publishAt;
    const nextExpiresAt = patch.expiresAt !== undefined ? patch.expiresAt : currentResult.value.expiresAt;
    if (nextPublishAt && nextExpiresAt && nextExpiresAt <= nextPublishAt) {
      return Err("Datum isteka mora biti posle datuma objave", 400);
    }

    return this.postRepo.update(id, assistantId, patch);
  }

  async schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean, publishToAllGroups: boolean): Promise<Result<Post>> {
    const ownerResult = await this.postRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.postRepo.schedule(id, assistantId, publishAt, notifyOnPublish, publishToAllGroups);
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const result = await this.postRepo.delete(id, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Objava nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }
}
