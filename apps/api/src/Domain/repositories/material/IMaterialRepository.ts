import type { Result } from "../../../shared/result";
import type { Material } from "../../models/Material";
import type { MaterialDetailDto } from "../../dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../dto/materials/MaterialSummaryDto";
import type { CreateMaterialDto } from "../../dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../dto/materials/UpdateMaterialDto";

export interface MaterialPage {
  data: MaterialSummaryDto[];
  total: number;
  totalPages: number;
  page: number;
}

export interface IMaterialRepository {
  findBySubject(subjectId: number, page: number, limit: number, visibleOnly?: boolean): Promise<Result<MaterialPage>>;
  findBySubjectGrouped(subjectId: number, visibleOnly?: boolean): Promise<Result<MaterialSummaryDto[]>>;
  findById(id: number): Promise<Result<MaterialDetailDto | null>>;
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>>;
  update(id: number, assistantId: number, dto: UpdateMaterialDto): Promise<Result<Material>>;
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
  delete(id: number, assistantId: number): Promise<Result<boolean>>;
  isOwner(id: number, assistantId: number): Promise<Result<boolean>>;
  schedule(id: number, assistantId: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>>;
}
