import type { Result } from "../../../core/Result";
import type { Assistant } from "../../models/Assistant";
import type { AssistantProfileDto } from "../../dto/common/AssistantProfileDto";

export interface IAssistantService {
  getAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  getProfile(id: number): Promise<Result<AssistantProfileDto | null>>;
}
