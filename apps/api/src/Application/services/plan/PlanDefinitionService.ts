import type { IPlanDefinitionRepository, PlanDefinition, UpdatePlanDefinitionData, CreatePlanDefinitionData } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import type { IPlanDefinitionService } from "../../../Domain/services/plan/IPlanDefinitionService";
import type { Result } from "../../../shared/result";
import { getPlanDefinitionsCache, setPlanDefinitionsCache, invalidatePlanDefinitionsCache } from "../../../Infrastructure/cache/planCache";

export class PlanDefinitionService implements IPlanDefinitionService {
  constructor(private readonly repo: IPlanDefinitionRepository) {}

  private async fromCache(): Promise<PlanDefinition[] | null> {
    return getPlanDefinitionsCache();
  }

  private async populateCache(): Promise<PlanDefinition[] | null> {
    const result = await this.repo.findAll();
    if (result.ok) {
      // Fire-and-forget: populate cache after DB read. Non-critical if it fails.
      void setPlanDefinitionsCache(result.value);
      return result.value;
    }
    return null;
  }

  async listPlans(): Promise<Result<PlanDefinition[]>> {
    const cached = await this.fromCache();
    if (cached) return { ok: true, value: cached };
    return this.repo.findAll();
  }

  async getPlan(id: number): Promise<Result<PlanDefinition | null>> {
    const cached = await this.fromCache() ?? await this.populateCache();
    if (cached) return { ok: true, value: cached.find((p) => p.id === id) ?? null };
    return this.repo.findById(id);
  }

  async getPlanByName(name: string): Promise<Result<PlanDefinition | null>> {
    const cached = await this.fromCache() ?? await this.populateCache();
    if (cached) return { ok: true, value: cached.find((p) => p.name === name) ?? null };
    return this.repo.findByName(name);
  }

  async createPlan(data: CreatePlanDefinitionData): Promise<Result<PlanDefinition>> {
    const result = await this.repo.create(data);
    if (result.ok) await invalidatePlanDefinitionsCache();
    return result;
  }

  async updatePlan(id: number, data: UpdatePlanDefinitionData): Promise<Result<PlanDefinition>> {
    const result = await this.repo.update(id, data);
    if (result.ok) await invalidatePlanDefinitionsCache();
    return result;
  }
}
