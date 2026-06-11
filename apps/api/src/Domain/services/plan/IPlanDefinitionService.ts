import type { Result } from "../../../shared/result";
import type { PlanDefinition, UpdatePlanDefinitionData, CreatePlanDefinitionData } from "../../repositories/plan/IPlanDefinitionRepository";

export interface IPlanDefinitionService {
  listPlans(): Promise<Result<PlanDefinition[]>>;
  getPlan(id: number): Promise<Result<PlanDefinition | null>>;
  getPlanByName(name: string): Promise<Result<PlanDefinition | null>>;
  createPlan(data: CreatePlanDefinitionData): Promise<Result<PlanDefinition>>;
  updatePlan(id: number, data: UpdatePlanDefinitionData): Promise<Result<PlanDefinition>>;
}
