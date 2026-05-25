import type { Result } from "@shared/result";
import type { Material } from "@Domain/models/Material";
import type { MaterialDetailDto } from "@Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "@Domain/dto/materials/MaterialSummaryDto";
import type { CreateMaterialDto } from "@Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "@Domain/dto/materials/UpdateMaterialDto";

export interface MaterialPage {
  data: MaterialSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}

export interface IMaterialRepository {
  findBySubject(subjectId: number, page: number, limit: number): Promise<Result<MaterialPage>>;
  findBySubjectGrouped(subjectId: number): Promise<Result<MaterialSummaryDto[]>>;
  findById(id: number): Promise<Result<MaterialDetailDto | null>>;
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>>;
  update(id: number, assistantId: number, dto: UpdateMaterialDto): Promise<Result<Material>>;
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
}
