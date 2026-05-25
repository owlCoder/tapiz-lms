import type { Result } from "../../../shared/result";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { AssistantProfileDto } from "../../../Domain/dto/common/AssistantProfileDto";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IAssistantService } from "../../../Domain/services/assistant/IAssistantService";

export class AssistantBaseService implements IAssistantService {
  constructor(private readonly assistantRepo: IAssistantRepository) {}

  async getAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>> {
    return this.assistantRepo.findAll();
  }

  async getProfile(id: number): Promise<Result<AssistantProfileDto | null>> {
    return this.assistantRepo.getProfile(id);
  }

  async updateInstitution(id: number, data: { universityId: number | null; facultyId: number | null; departmentId: number | null; chairId: number | null }): Promise<Result<void>> {
    return this.assistantRepo.updateInstitution(id, data);
  }
}
