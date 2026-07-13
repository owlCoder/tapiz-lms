import type { Result } from "../../../shared/result";

export interface PlanDefinition {
  id: number;
  name: string;
  label: string;
  features: string[];
  maxSubjects: number | null;
  maxStorageBytes: number | null;
  sortOrder: number;
}

export interface UpdatePlanDefinitionData {
  label?: string;
  features?: string[];
  maxSubjects?: number | null;
  maxStorageBytes?: number | null;
  sortOrder?: number;
}

export interface CreatePlanDefinitionData {
  name: string;
  label: string;
  features: string[];
  maxSubjects?: number | null;
  maxStorageBytes?: number | null;
  sortOrder?: number;
}

export interface IPlanDefinitionRepository {
  findAll(): Promise<Result<PlanDefinition[]>>;
  findById(id: number): Promise<Result<PlanDefinition | null>>;
  findByName(name: string): Promise<Result<PlanDefinition | null>>;
  create(data: CreatePlanDefinitionData): Promise<Result<PlanDefinition>>;
  update(id: number, data: UpdatePlanDefinitionData): Promise<Result<PlanDefinition>>;
}
