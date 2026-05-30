import type { Result } from "../../../shared/result";
import type { MaterialPublicToken } from "../../models/MaterialPublicToken";

export interface IMaterialPublicTokenRepository {
  upsert(materialId: number, expiresAt: Date | null): Promise<Result<MaterialPublicToken>>;
  findByMaterialId(materialId: number): Promise<Result<MaterialPublicToken | null>>;
  findByToken(token: string): Promise<Result<MaterialPublicToken | null>>;
  deleteByMaterialId(materialId: number): Promise<Result<void>>;
}
