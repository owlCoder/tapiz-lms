import type { Result } from "../../../shared/result";
import type { Material } from "../../models/Material";
import type { MaterialDetailDto } from "../../dto/materials/MaterialDetailDto";
import type { MaterialSummaryDto } from "../../dto/materials/MaterialSummaryDto";
import type { MaterialPage } from "../../repositories/material/IMaterialRepository";
import type { CreateMaterialDto } from "../../dto/materials/CreateMaterialDto";
import type { UpdateMaterialDto } from "../../dto/materials/UpdateMaterialDto";

/**
 * Who is asking. Read paths need the caller's identity, not just their role: a `subjectId` in a
 * URL is a request rather than a permission, so the service checks enrolment (student) or
 * teaching access (assistant) before returning course material.
 */
export interface MaterialCaller {
  id: number;
  role: string;
}

/**
 * The subject-level read check, exposed so the attachment service can apply the same rule before
 * minting a signed download URL. A signed link is credential-free once issued, so it must not be
 * handed to a caller who could not read the listing it belongs to.
 */
export interface IMaterialSubjectAccess {
  assertSubjectReadable(subjectId: number, caller: MaterialCaller): Promise<Result<void>>;
}

export interface IMaterialBaseService extends IMaterialSubjectAccess {
  getBySubject(subjectId: number, caller: MaterialCaller, page: number, limit: number, visibleOnly?: boolean): Promise<Result<MaterialPage>>;
  getBySubjectGrouped(subjectId: number, caller: MaterialCaller, visibleOnly?: boolean): Promise<Result<MaterialSummaryDto[]>>;
  getById(id: number, caller: MaterialCaller): Promise<Result<MaterialDetailDto>>;
  create(assistantId: number, subjectId: number, dto: CreateMaterialDto): Promise<Result<Material>>;
  update(assistantId: number, id: number, dto: UpdateMaterialDto): Promise<Result<Material>>;
  reorderInFolder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
  delete(assistantId: number, id: number): Promise<Result<void>>;
  schedule(assistantId: number, id: number, publishAt: Date | null, notifyOnPublish: boolean): Promise<Result<Material>>;
}
