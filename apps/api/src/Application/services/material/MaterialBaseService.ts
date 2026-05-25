import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Material } from "../../../Domain/models/Material";
import type { MaterialDetailDto } from "../../../Domain/dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../../Domain/dto/materials/MaterialSummaryDto";
import type { MaterialPage, IMaterialRepository } from "../../../Domain/repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../../Domain/dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../../Domain/dto/materials/UpdateMaterialDto";
import type { IMaterialBaseService } from "../../../Domain/services/material/IMaterialBaseService";

export class MaterialBaseService implements IMaterialBaseService {
  constructor(private readonly materialRepo: IMaterialRepository) {}

  getBySubject(subjectId: number, page: number, limit: number): Promise<Result<MaterialPage>> {
    return this.materialRepo.findBySubject(subjectId, page, limit);
  }

  getBySubjectGrouped(subjectId: number): Promise<Result<MaterialSummaryDto[]>> {
    return this.materialRepo.findBySubjectGrouped(subjectId);
  }

  async getById(id: number): Promise<Result<MaterialDetailDto>> {
    const result = await this.materialRepo.findById(id);
    if (!result.ok) return result;
    if (!result.value) return Err("Materijal nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(result.value);
  }

  async create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>> {
    if (!dto.title?.trim()) return Err("Naslov je obavezan", StatusByCode[ErrorCode.VALIDATION]);

    return this.materialRepo.create(assistantId, subjectId, {
      title:       dto.title.trim(),
      description: dto.description?.trim() ?? "",
      folder:      dto.folder?.trim() ?? "",
    });
  }

  async update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>> {
    const ownerResult = await this.materialRepo.isOwner(id, assistantId);
    if (!ownerResult.ok) return ownerResult;
    if (!ownerResult.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);

    const patch: UpdateMaterialDto = {};
    if (dto.title       !== undefined) patch.title       = dto.title.trim();
    if (dto.description !== undefined) patch.description = dto.description.trim();
    if (dto.folder      !== undefined) patch.folder      = dto.folder.trim();

    return this.materialRepo.update(id, assistantId, patch);
  }

  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>> {
    return this.materialRepo.reorderInFolder(assistantId, orderedIds);
  }

  async delete(assistantId: number, id: number): Promise<Result<void>> {
    const result = await this.materialRepo.delete(id, assistantId);
    if (!result.ok) return result;
    if (!result.value) return Err("Materijal nije pronađen ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }
}
