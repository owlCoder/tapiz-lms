import type { Result } from "../../../shared/result";
import type { Assistant } from "../../models/Assistant";
import type { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";

export interface IAssistantService {
  getAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  getProfile(id: number): Promise<Result<AssistantProfileDto | null>>;
  updateInstitution(id: number, data: { universityId: number | null; facultyId: number | null; departmentId: number | null; chairId: number | null }): Promise<Result<void>>;
}
