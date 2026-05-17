// src/Application/facades/AssistantService.ts
import type { Result } from "../../shared/result";
import type { Assistant } from "../../Domain/models/Assistant";
import type { AssistantProfileDto } from "../../Domain/dto/common/AssistantProfileDto";
import type { IAssistantService } from "../../Domain/services/facades/IAssistantService";

export class AssistantServiceFacade implements IAssistantService {
  constructor(private readonly baseService: IAssistantService) {}

  async getAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>> {
    return this.baseService.getAll();
  }

  async getProfile(id: number): Promise<Result<AssistantProfileDto | null>> {
    return this.baseService.getProfile(id);
  }

  async updateInstitution(id: number, data: { universityId: number | null; facultyId: number | null; departmentId: number | null; chairId: number | null }): Promise<Result<void>> {
    return this.baseService.updateInstitution(id, data);
  }
}
