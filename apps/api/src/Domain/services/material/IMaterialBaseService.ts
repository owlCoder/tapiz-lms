import type { Result } from "@shared/result";
import type { Material } from "@Domain/models/Material";
import type { MaterialDetailDto } from "@Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "@Domain/dto/materials/MaterialSummaryDto";
import type { MaterialPage } from "@Domain/repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "@Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "@Domain/dto/materials/UpdateMaterialDto";

export interface IMaterialBaseService {
  getBySubject(subjectId: number, page: number, limit: number): Promise<Result<MaterialPage>>;
  getBySubjectGrouped(subjectId: number): Promise<Result<MaterialSummaryDto[]>>;
  getById(id: number): Promise<Result<MaterialDetailDto>>;
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>>;
  update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>>;
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
}
