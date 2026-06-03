import type { IMaterialService } from "../../../Domain/services/material/IMaterialService";
import type { Result } from "../../../shared/result";
import type { Material } from "../../../Domain/models/Material";
import type { MaterialAttachment } from "../../../Domain/models/MaterialAttachment";
import type { MaterialDetailDto } from "../../../Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../../Domain/dto/materials/MaterialSummaryDto";
import type { MaterialPage } from "../../../Domain/repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../../Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../../Domain/dto/materials/UpdateMaterialDto";
import type { IMaterialBaseService } from "../../../Domain/services/material/IMaterialBaseService";
import type { IMaterialAttachmentService } from "../../../Domain/services/material/IMaterialAttachmentService";

export class MaterialService implements IMaterialService {
  constructor(
    private readonly base: IMaterialBaseService,
    private readonly attachment: IMaterialAttachmentService,
  ) {}

  getBySubject(subjectId: number, page: number, limit: number): Promise<Result<MaterialPage>> { return this.base.getBySubject(subjectId, page, limit); }
  getBySubjectGrouped(subjectId: number): Promise<Result<MaterialSummaryDto[]>> { return this.base.getBySubjectGrouped(subjectId); }
  getById(id: number): Promise<Result<MaterialDetailDto>> { return this.base.getById(id); }
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>> { return this.base.create(assistantId, subjectId, dto); }
  update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>> { return this.base.update(assistantId, id, dto); }
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>> { return this.base.reorderInFolder(assistantId, orderedIds); }
  delete(assistantId: number, id: number): Promise<Result<void>> { return this.base.delete(assistantId, id); }
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>> { return this.base.schedule(assistantId, id, publishAt, notifyOnPublish); }

  uploadAttachment(assistantId: number, materialId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<MaterialAttachment>> { return this.attachment.upload(assistantId, materialId, fileName, mimeType, buffer); }
  deleteAttachment(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>> { return this.attachment.delete(assistantId, materialId, attachmentId); }
  getAttachmentDownloadUrl(attachmentId: number): Promise<Result<string>> { return this.attachment.getDownloadUrl(attachmentId); }
}
