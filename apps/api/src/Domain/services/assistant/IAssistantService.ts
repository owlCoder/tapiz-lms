import type { Result } from "../../../shared/result";
import type { Assistant } from "../../models/Assistant";
import type { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";
import type { InstitutionLinkDto } from "../../dto/common/InstitutionLinkDto";

export interface IAssistantService {
  getAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  getProfile(id: number): Promise<Result<AssistantProfileDto | null>>;
  updateInstitution(id: number, data: InstitutionLinkDto): Promise<Result<void>>;
}
