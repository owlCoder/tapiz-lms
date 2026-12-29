import type { Result } from "../../../shared/result";
import type { Assistant } from "../../../Domain/models/Assistant";
import type { AssistantProfileDto } from "../../../Domain/dto/common/AssistantProfileDto";
import type { InstitutionLinkDto } from "../../../Domain/dto/common/InstitutionLinkDto";
import type { IAssistantRepository } from "../../../Domain/repositories/assistant/IAssistantRepository";
import type { IAssistantService } from "../../../Domain/services/assistant/IAssistantService";

import { ErrCode, Ok } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class AssistantBaseService implements IAssistantService {
  constructor(private readonly assistantRepo: IAssistantRepository) {}

  async getAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>> {
    return this.assistantRepo.findAll();
  }

  async getProfile(id: number): Promise<Result<AssistantProfileDto | null>> {
    return this.assistantRepo.getProfile(id);
  }

  /** Self-service: repeating the current link is accepted, changing it is an administrator's job. */
  async updateInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>> {
    const current = await this.assistantRepo.findById(id);
    if (!current.ok) return current;
    const links = ["universityId", "facultyId", "departmentId", "chairId"] as const;
    if (links.some((link) => data[link] !== undefined && data[link] !== current.value[link])) return ErrCode(MessageCode.ACCESS_DENIED);
    return Ok(undefined);
  }
}
