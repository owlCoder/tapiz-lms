import type { Result } from "../../../shared/result";
import type { Material } from "../../models/Material";
import type { MaterialAttachment } from "../../models/MaterialAttachment";
import type { MaterialDetailDto } from "../../dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../dto/materials/MaterialSummaryDto";
import type { MaterialPage } from "../../repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../dto/materials/UpdateMaterialDto";
import type { MaterialCaller } from "./IMaterialBaseService";

export interface IMaterialService {
  getBySubject(subjectId: number, caller: MaterialCaller, page: number, limit: number, visibleOnly?: boolean): Promise<Result<MaterialPage>>;
  getBySubjectGrouped(subjectId: number, caller: MaterialCaller, visibleOnly?: boolean): Promise<Result<MaterialSummaryDto[]>>;
  getById(id: number, caller: MaterialCaller): Promise<Result<MaterialDetailDto>>;
  assertSubjectReadable(subjectId: number, caller: MaterialCaller): Promise<Result<void>>;
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>>;
  update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>>;
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>>;
  uploadAttachment(assistantId: number, materialId: number, fileName: string, mimeType: string, buffer: Buffer): Promise<Result<MaterialAttachment>>;
  deleteAttachment(assistantId: number, materialId: number, attachmentId: number): Promise<Result<void>>;
  getAttachmentDownloadUrl(attachmentId: number, caller: MaterialCaller): Promise<Result<string>>;
}
