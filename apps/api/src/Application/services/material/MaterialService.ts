import type { IMaterialService } from "../../../Domain/services/material/IMaterialService";
import type { Result } from "../../../shared/result";
import type { Material } from "../../../Domain/models/Material";
import type { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { MaterialDetailDto } from "../../../Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../../Domain/dto/materials/MaterialSummaryDto";
import type { MaterialPage } from "../../../Domain/repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../../Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../../Domain/dto/materials/UpdateMaterialDto";
import type { IMaterialBaseService, MaterialCaller } from "../../../Domain/services/material/IMaterialBaseService";
import type { IMaterialAttachmentService } from "../../../Domain/services/material/IMaterialAttachmentService";
import type { INotificationBaseService } from "../../../Domain/services/notification/INotificationBaseService";
import type { IActivityLogService } from "../../../Domain/services/activityLog/IActivityLogService";
import { isVisibleNow } from "../../../shared/visibility";
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";

export class MaterialService implements IMaterialService {
  constructor(
    private readonly base: IMaterialBaseService,
    private readonly attachment: IMaterialAttachmentService,
    private readonly notificationSvc?: INotificationBaseService,
    private readonly activityLog?: IActivityLogService,
  ) {}

  getBySubject(subjectId: number, caller: MaterialCaller, page: number, limit: number, visibleOnly = false): Promise<Result<MaterialPage>> {
    return this.base.getBySubject(subjectId, caller, page, limit, visibleOnly);
  }
  getBySubjectGrouped(subjectId: number, caller: MaterialCaller, visibleOnly = false): Promise<Result<MaterialSummaryDto[]>> {
    return this.base.getBySubjectGrouped(subjectId, caller, visibleOnly);
  }
  getById(id: number, caller: MaterialCaller): Promise<Result<MaterialDetailDto>> { return this.base.getById(id, caller); }
  assertSubjectReadable(subjectId: number, caller: MaterialCaller): Promise<Result<void>> {
    return this.base.assertSubjectReadable(subjectId, caller);
  }

  async create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>> {
    const result = await this.base.create(assistantId, subjectId, dto);
    if (result.ok) {
      const m = result.value;
      const visible = m.isPublished && isVisibleNow(m.publishAt, m.expiresAt);
      const logged = this.activityLog?.log({ assistantId, subjectId: m.subject_id, entity: "material", action: visible ? "published" : "created", entityId: m.id, entityTitle: m.title });
      if (logged) runInBackground("material-activity-log-created", logged);
      if (visible && m.notifyOnPublish && this.notificationSvc) {
        runInBackground("material-notify-created", this.notificationSvc.send(assistantId, { subjectId: m.subject_id, message: `Novi materijal: ${m.title}` }));
      }
    }
    return result;
  }

  async update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>> {
    const result = await this.base.update(assistantId, id, dto);
    if (result.ok) {
      const m = result.value;
      const visible = isVisibleNow(m.publishAt, m.expiresAt);
      const action = dto.isPublished === false ? "unpublished" : dto.isPublished === true && visible ? "published" : "updated";
      const logged = this.activityLog?.log({ assistantId, subjectId: m.subject_id, entity: "material", action, entityId: m.id, entityTitle: m.title });
      if (logged) runInBackground("material-activity-log-updated", logged);
      if (dto.isPublished === true && visible && m.notifyOnPublish && this.notificationSvc) {
        runInBackground("material-notify-updated", this.notificationSvc.send(assistantId, { subjectId: m.subject_id, message: `Novi materijal: ${m.title}` }));
      }
    }
    return result;
  }

  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>> { return this.base.reorderInFolder(assistantId, orderedIds); }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const existing = await this.base.getById(id, { id: assistantId, role: "assistant" });
    // Never touch storage until the ownership-aware read succeeds. `deleteAllForMaterial`
    // intentionally has no caller parameter, so calling it after a forbidden/not-found result
    // would let an assistant delete another material's files even though the DB delete returns 403.
    if (!existing.ok) return existing;
    // Must read + delete storage files BEFORE the DB delete below: the DB
    // cascade (material_attachments.material_id → materials.id) removes the
    // attachment rows the moment the material row is deleted, so there would
    // be nothing left telling us which R2/MinIO files to clean up.
    const cleared = await this.attachment.deleteAllForMaterial(id);
    if (!cleared.ok) return cleared;
    const result = await this.base.delete(assistantId, id);
    if (result.ok) {
      const subjectId = existing.value.subject_id;
      const entityTitle = existing.value.title;
      const logged = this.activityLog?.log({ assistantId, subjectId, entity: "material", action: "deleted", entityId: id, entityTitle });
      if (logged) runInBackground("material-activity-log-deleted", logged);
    }
    return result;
  }
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>> { return this.base.schedule(assistantId, id, publishAt, notifyOnPublish); }

  uploadAttachment(assistantId: number, materialId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<MaterialAttachment>> { return this.attachment.upload(assistantId, materialId, fileName, mimeType, buffer); }
  deleteAttachment(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>> { return this.attachment.delete(assistantId, materialId, attachmentId); }
  getAttachmentDownloadUrl(attachmentId: number, caller: MaterialCaller): Promise<Result<string>> { return this.attachment.getDownloadUrl(attachmentId, caller); }
}
