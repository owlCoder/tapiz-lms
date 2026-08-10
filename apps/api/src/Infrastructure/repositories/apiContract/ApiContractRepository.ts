import { and, asc, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { apiChangeSubscriptions, apiContractChanges, apiContractVersions, apiKeys, outboxEvents } from "../../db/schema";
import type { IApiContractRepository } from "../../../Domain/repositories/apiContract/IApiContractRepository";
import type { ApiContractScope, ApiContractSubscriptionInput, ApiContractVersionInput, ApiContractVersionPatch, ApiContractChangeInput } from "../../../Domain/services/apiContract/IApiContractService";
import type { ApiChangeSubscription, ApiContractChange, ApiContractVersion } from "../../../Domain/models/ApiContractVersion";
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

  async findVersion(id: number): Promise<Result<ApiContractVersion | null>> {
    return repoTry("ApiContractRepository.findVersion", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(apiContractVersions).where(eq(apiContractVersions.id, id)).limit(1);
      return row ? versionModel(row) : null;
    });
  }

  async createVersion(actorId: number, input: ApiContractVersionInput, dates: { releaseAt: Date; deprecationAt: Date | null; sunsetAt: Date | null }): Promise<Result<ApiContractVersion>> {
    return repoTry("ApiContractRepository.createVersion", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [row] = await tx.insert(apiContractVersions).values({
        slug: input.slug, version: input.version, status: input.status, releaseAt: dates.releaseAt,
        deprecationAt: dates.deprecationAt, sunsetAt: dates.sunsetAt, migrationUrl: input.migrationUrl ?? null,
        notes: input.notes ?? null, createdBy: actorId, updatedBy: actorId,
      }).returning();
      await tx.insert(outboxEvents).values({ eventType: "api.contract.changed", aggregateType: "api_contract_version", aggregateId: String(row.id), payload: { versionId: row.id, slug: row.slug, version: row.version, status: row.status, change: "created" } });
      return versionModel(row);
    }));
  }

  async updateVersion(actorId: number, id: number, input: ApiContractVersionPatch, dates: { releaseAt?: Date; deprecationAt?: Date | null; sunsetAt?: Date | null }): Promise<Result<ApiContractVersion | null>> {
    return repoTry("ApiContractRepository.updateVersion", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [row] = await tx.update(apiContractVersions).set({
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(dates.releaseAt !== undefined ? { releaseAt: dates.releaseAt } : {}),
        ...(dates.deprecationAt !== undefined ? { deprecationAt: dates.deprecationAt } : {}),
        ...(dates.sunsetAt !== undefined ? { sunsetAt: dates.sunsetAt } : {}),
        ...(input.migrationUrl !== undefined ? { migrationUrl: input.migrationUrl } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        updatedBy: actorId, updatedAt: new Date(),
      }).where(eq(apiContractVersions.id, id)).returning();
      if (row) await tx.insert(outboxEvents).values({ eventType: "api.contract.changed", aggregateType: "api_contract_version", aggregateId: String(id), payload: { versionId: row.id, slug: row.slug, version: row.version, status: row.status, change: "updated" } });
      return row ? versionModel(row) : null;
    }));
  }

  async createChange(versionId: number, input: ApiContractChangeInput): Promise<Result<ApiContractChange>> {
    return repoTry("ApiContractRepository.createChange", MessageCode.INTERNAL_ERROR, async () => this.db.transaction(async (tx) => {
      const [row] = await tx.insert(apiContractChanges).values({
        versionId, path: input.path, field: input.field ?? null, changeType: input.changeType,
        breaking: input.breaking, summary: input.summary, migrationNotes: input.migrationNotes ?? null,
      }).returning();
      await tx.insert(outboxEvents).values({ eventType: "api.contract.changed", aggregateType: "api_contract_change", aggregateId: String(row.id), payload: { versionId, path: row.path, changeType: row.changeType, breaking: row.breaking } });
      return changeModel(row);
    }));
  }

  listChanges(versionId: number): Promise<Result<ApiContractChange[]>> {
    return repoTry("ApiContractRepository.listChanges", MessageCode.INTERNAL_ERROR, async () =>
      (await this.db.select().from(apiContractChanges).where(eq(apiContractChanges.versionId, versionId)).orderBy(asc(apiContractChanges.createdAt))).map(changeModel));
  }

  listSubscriptions(scope: ApiContractScope): Promise<Result<ApiChangeSubscription[]>> {
    return repoTry("ApiContractRepository.listSubscriptions", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [];
      if (scope.universityId !== undefined) conditions.push(eq(apiKeys.universityId, scope.universityId));
      if (scope.facultyId !== undefined) conditions.push(eq(apiKeys.facultyId, scope.facultyId));
      const rows = await this.db.select({ subscription: apiChangeSubscriptions, key: apiKeys })
        .from(apiChangeSubscriptions).innerJoin(apiKeys, eq(apiChangeSubscriptions.apiKeyId, apiKeys.id))
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(apiChangeSubscriptions.updatedAt));
      return rows.map(({ subscription, key }) => ({
        id: subscription.id, apiKeyId: key.id, apiKeyName: key.name, keyPrefix: key.keyPrefix,
        channel: subscription.channel as ApiChangeSubscription["channel"], active: subscription.active,
        createdAt: subscription.createdAt, updatedAt: subscription.updatedAt,
      }));
    });
  }

  async findApiKeyBinding(id: number): Promise<Result<{ id: number; name: string; keyPrefix: string; universityId: number | null; facultyId: number | null } | null>> {
    return repoTry("ApiContractRepository.findApiKeyBinding", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ id: apiKeys.id, name: apiKeys.name, keyPrefix: apiKeys.keyPrefix, universityId: apiKeys.universityId, facultyId: apiKeys.facultyId })
        .from(apiKeys).where(eq(apiKeys.id, id)).limit(1);
      return row ?? null;
    });
  }

  async upsertSubscription(scope: ApiContractScope, input: ApiContractSubscriptionInput): Promise<Result<ApiChangeSubscription | null>> {
    return repoTry("ApiContractRepository.upsertSubscription", MessageCode.INTERNAL_ERROR, async () => {
      const conditions = [eq(apiKeys.id, input.apiKeyId)];
      if (scope.universityId !== undefined) conditions.push(eq(apiKeys.universityId, scope.universityId));
      if (scope.facultyId !== undefined) conditions.push(eq(apiKeys.facultyId, scope.facultyId));
      const [key] = await this.db.select().from(apiKeys).where(and(...conditions)).limit(1);
      if (!key) return null;
      const [row] = await this.db.insert(apiChangeSubscriptions).values({
        apiKeyId: input.apiKeyId, channel: input.channel, active: input.active, createdBy: key.createdBy,
      }).onConflictDoUpdate({
        target: [apiChangeSubscriptions.apiKeyId, apiChangeSubscriptions.channel],
        set: { active: input.active, updatedAt: new Date() },
      }).returning();
      return { id: row.id, apiKeyId: key.id, apiKeyName: key.name, keyPrefix: key.keyPrefix,
        channel: row.channel as ApiChangeSubscription["channel"], active: row.active,
        createdAt: row.createdAt, updatedAt: row.updatedAt };
    });
  }
}
