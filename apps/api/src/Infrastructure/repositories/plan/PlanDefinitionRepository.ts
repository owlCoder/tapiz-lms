import { asc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { planDefinitions } from "../../db/schema";
import type { IPlanDefinitionRepository, PlanDefinition, UpdatePlanDefinitionData, CreatePlanDefinitionData } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import { Ok, type Result, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function rowToPlanDefinition(row: typeof planDefinitions.$inferSelect): PlanDefinition {
  return {
    id: row.id,
    name: row.name,
    label: row.label,
    features: (row.features as string[]) ?? [],
    maxSubjects: row.maxSubjects ?? null,
    maxStorageBytes: row.maxStorageBytes ?? null,
    sortOrder: row.sortOrder,
  };
}

export class PlanDefinitionRepository implements IPlanDefinitionRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async findAll(): Promise<Result<PlanDefinition[]>> {
    try {
      const rows = await this.db.select().from(planDefinitions).orderBy(asc(planDefinitions.sortOrder));
      return Ok(rows.map(rowToPlanDefinition));
    } catch (err) {
      this.logger.error("[PlanDefinitionRepository.findAll]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findById(id: number): Promise<Result<PlanDefinition | null>> {
    try {
      const rows = await this.db.select().from(planDefinitions).where(eq(planDefinitions.id, id)).limit(1);
      return Ok(rows[0] ? rowToPlanDefinition(rows[0]) : null);
    } catch (err) {
      this.logger.error("[PlanDefinitionRepository.findById]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findByName(name: string): Promise<Result<PlanDefinition | null>> {
    try {
      const rows = await this.db.select().from(planDefinitions).where(eq(planDefinitions.name, name)).limit(1);
      return Ok(rows[0] ? rowToPlanDefinition(rows[0]) : null);
    } catch (err) {
      this.logger.error("[PlanDefinitionRepository.findByName]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async create(data: CreatePlanDefinitionData): Promise<Result<PlanDefinition>> {
    try {
      const row = await insertAndReturn(this.db, planDefinitions, {
        name: data.name,
        label: data.label,
        features: data.features,
        maxSubjects: data.maxSubjects ?? null,
        maxStorageBytes: data.maxStorageBytes ?? null,
        sortOrder: data.sortOrder ?? 0,
      });
      return Ok(rowToPlanDefinition(row));
    } catch (err) {
      this.logger.error("[PlanDefinitionRepository.create]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async update(id: number, data: UpdatePlanDefinitionData): Promise<Result<PlanDefinition>> {
    try {
      const values: Record<string, unknown> = { updatedAt: new Date() };
      if (data.label !== undefined) values["label"] = data.label;
      if (data.features !== undefined) values["features"] = data.features;
      if ("maxSubjects" in data) values["maxSubjects"] = data.maxSubjects ?? null;
      if ("maxStorageBytes" in data) values["maxStorageBytes"] = data.maxStorageBytes ?? null;
      if (data.sortOrder !== undefined) values["sortOrder"] = data.sortOrder;

      const [row] = await updateAndReturn(this.db, planDefinitions, values as Partial<typeof planDefinitions.$inferInsert>, eq(planDefinitions.id, id));
      if (!row) return ErrCode(MessageCode.PLAN_NOT_FOUND);
      return Ok(rowToPlanDefinition(row));
    } catch (err) {
      this.logger.error("[PlanDefinitionRepository.update]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
