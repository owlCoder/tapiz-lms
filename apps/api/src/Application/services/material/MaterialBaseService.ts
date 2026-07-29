import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { Material } from "../../../Domain/models/Material";
import type { MaterialDetailDto } from "../../../Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../../Domain/dto/materials/MaterialSummaryDto";
import type { MaterialPage, IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../../Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../../Domain/dto/materials/UpdateMaterialDto";
import type { IMaterialBaseService } from "../../../Domain/services/material/IMaterialBaseService";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { MaterialCaller } from "../../../Domain/services/material/IMaterialBaseService";

export class MaterialBaseService implements IMaterialBaseService {
  constructor(
    private readonly materialRepo: IMaterialRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
  ) {}

  /**
   * Confirms the caller has a reason to read a subject's materials at all.
   *
   * `subjectId` arrives as a URL parameter, so on its own it is a request, not a permission.
   * A student must be enrolled; an assistant must teach the subject. Course materials include
   * unpublished drafts and exam preparation, so the read paths need the same check the write
   * paths have always had.
   *
   * `super_admin` and `faculty_manager` administer institutions rather than individual subjects
   * and keep their existing reach.
   */
  async assertSubjectReadable(
    subjectId: number,
    caller: MaterialCaller,
  ): Promise<Result<void>> {
    if (caller.role === "super_admin" || caller.role === "faculty_manager") return Ok(undefined);

    if (caller.role === "student") {
      const enrollment = await this.subjectEnrollmentRepo.findEnrollment(caller.id, subjectId);
      if (!enrollment.ok) return enrollment;
      // Reported as "not found", not "denied": a distinct error would confirm that a subject id
      // exists, and ids are sequential.
      if (!enrollment.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND);
      return Ok(undefined);
    }

    const access = await this.subjectAssistantRepo.hasAccess(caller.id, subjectId);
    if (!access.ok) return access;
    if (!access.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND);
    return Ok(undefined);
  }

  async getBySubject(subjectId: number, caller: MaterialCaller, page: number, limit: number, visibleOnly = false): Promise<Result<MaterialPage>> {
    const allowed = await this.assertSubjectReadable(subjectId, caller);
    if (!allowed.ok) return allowed;
    return this.materialRepo.findBySubject(subjectId, page, limit, visibleOnly);
  }

  async getBySubjectGrouped(subjectId: number, caller: MaterialCaller, visibleOnly = false): Promise<Result<MaterialSummaryDto[]>> {
    const allowed = await this.assertSubjectReadable(subjectId, caller);
    if (!allowed.ok) return allowed;
    return this.materialRepo.findBySubjectGrouped(subjectId, visibleOnly);
  }

  async getById(id: number, caller: MaterialCaller): Promise<Result<MaterialDetailDto>> {
    const result = await this.materialRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND);
    // The material names its own subject, so the same check applies here as to a listing.
    const allowed = await this.assertSubjectReadable(result.value.subject_id, caller);
    if (!allowed.ok) return allowed;
    return Ok(result.value);
  }

  async create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>> {
    if (dto.publishAt && dto.expiresAt && dto.expiresAt <= dto.publishAt) {
      return ErrCode(MessageCode.EXPIRY_BEFORE_PUBLISH);
    }

    // `subjectId` is a URL param, so without this any assistant could publish material into
    // another faculty's subject — and with `notifyOnPublish` it would be pushed to every
    // student enrolled there as a trusted course announcement.
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);

    return this.materialRepo.create(assistantId, subjectId, {
      title:           dto.title.trim(),
      description:     dto.description?.trim() ?? "",
      folder:          dto.folder?.trim() ?? "",
      isPublished:     dto.isPublished     ?? true,
      publishAt:       dto.publishAt       ?? null,
      expiresAt:       dto.expiresAt       ?? null,
      lockAfter:       dto.lockAfter       ?? null,
      notifyOnPublish: dto.notifyOnPublish ?? false,
    });
  }

  async update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>> {
    const ownerResult = await this.materialRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);
    const currentResult = await this.materialRepo.findById(id);
    if (!currentResult.ok) return currentResult;
    if (!currentResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND);

    const patch: UpdateMaterialDto = {};
    if (dto.title           !== undefined) patch.title           = dto.title.trim();
    if (dto.description     !== undefined) patch.description     = dto.description.trim();
    if (dto.folder          !== undefined) patch.folder          = dto.folder.trim();
    if (dto.isLocked        !== undefined) patch.isLocked        = dto.isLocked;
    if (dto.isPublished     !== undefined) patch.isPublished     = dto.isPublished;
    if (dto.publishAt       !== undefined) patch.publishAt       = dto.publishAt;
    if (dto.expiresAt       !== undefined) patch.expiresAt       = dto.expiresAt;
    if (dto.lockAfter       !== undefined) patch.lockAfter       = dto.lockAfter;
    if (dto.notifyOnPublish !== undefined) patch.notifyOnPublish = dto.notifyOnPublish;

    const nextPublishAt = patch.publishAt !== undefined ? patch.publishAt : currentResult.value.publishAt;
    const nextExpiresAt = patch.expiresAt !== undefined ? patch.expiresAt : currentResult.value.expiresAt;
    if (nextPublishAt && nextExpiresAt && nextExpiresAt <= nextPublishAt) {
      return ErrCode(MessageCode.EXPIRY_BEFORE_PUBLISH);
    }

    return this.materialRepo.update(id, assistantId, patch);
  }

  async schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>> {
    const ownerResult = await this.materialRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);
    return this.materialRepo.schedule(id, assistantId, publishAt, notifyOnPublish);
  }

  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    return this.materialRepo.reorderInFolder(assistantId, orderedIds);
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const result = await this.materialRepo.delete(id, assistantId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.MATERIAL_NOT_FOUND_OR_FORBIDDEN);
    return Ok(undefined);
  }
}
