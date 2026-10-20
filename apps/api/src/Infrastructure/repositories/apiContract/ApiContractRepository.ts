import { asc, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { apiContractChanges, apiContractVersions } from "../../db/schema";
import type { IApiContractRepository } from "../../../Domain/repositories/apiContract/IApiContractRepository";
import type { ApiContractChange, ApiContractVersion } from "../../../Domain/models/ApiContractVersion";
import { MessageCode } from "../../../shared/errorCode";
import { type Result } from "../../../shared/result";
import { repoTry } from "../repoTry";

const versionModel = (r: typeof apiContractVersions.$inferSelect): ApiContractVersion => ({
  id: r.id, slug: r.slug, version: r.version, status: r.status as ApiContractVersion["status"],
  releaseAt: r.releaseAt, deprecationAt: r.deprecationAt, sunsetAt: r.sunsetAt,
  migrationUrl: r.migrationUrl, notes: r.notes, createdBy: r.createdBy, updatedBy: r.updatedBy,
  createdAt: r.createdAt, updatedAt: r.updatedAt,
});

const changeModel = (r: typeof apiContractChanges.$inferSelect): ApiContractChange => ({
  id: r.id, versionId: r.versionId, path: r.path, field: r.field,
  changeType: r.changeType as ApiContractChange["changeType"], breaking: r.breaking,
  summary: r.summary, migrationNotes: r.migrationNotes, createdAt: r.createdAt,
});

export class ApiContractRepository implements IApiContractRepository {
  constructor(private readonly db: Db) {}

  listVersions(): Promise<Result<ApiContractVersion[]>> {
    return repoTry("ApiContractRepository.listVersions", MessageCode.INTERNAL_ERROR, async () =>
      (await this.db.select().from(apiContractVersions).orderBy(desc(apiContractVersions.releaseAt))).map(versionModel));
  }

  listChanges(versionId: number): Promise<Result<ApiContractChange[]>> {
    return repoTry("ApiContractRepository.listChanges", MessageCode.INTERNAL_ERROR, async () =>
      (await this.db.select().from(apiContractChanges).where(eq(apiContractChanges.versionId, versionId)).orderBy(asc(apiContractChanges.createdAt))).map(changeModel));
  }
}
