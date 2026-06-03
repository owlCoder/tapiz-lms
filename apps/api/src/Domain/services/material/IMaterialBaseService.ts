import type { Result } from "../../../shared/result";
import type { Material } from "../../models/Material";
import type { MaterialDetailDto } from "../../dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../dto/materials/MaterialSummaryDto";
import type { MaterialPage } from "../../repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../dto/materials/UpdateMaterialDto";

export interface IMaterialBaseService {
  getBySubject(subjectId: number, page: number, limit: number, visibleOnly?: boolean): Promise<Result<MaterialPage>>;
  getBySubjectGrouped(subjectId: number, visibleOnly?: boolean): Promise<Result<MaterialSummaryDto[]>>;
  getById(id: number): Promise<Result<MaterialDetailDto>>;
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>>;
  update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>>;
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>>;
}
