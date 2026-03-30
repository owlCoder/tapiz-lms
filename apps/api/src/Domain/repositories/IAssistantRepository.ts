import { Result } from "../../core/Result";
import { Assistant } from "../../entities/Assistant";

export interface AssistantProfileDto {
  email: string;
  firstName: string;
  lastName: string;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export interface IAssistantRepository {
  findByEmail(email: string): Promise<Result<Assistant | null>>;
  findById(id: number): Promise<Result<Assistant>>;
  findAll(): Promise<Result<Pick<Assistant, "id" | "firstName" | "lastName" | "email">[]>>;
  save(assistant: Partial<Assistant>): Promise<Result<Assistant>>;
  update(assistant: Assistant): Promise<Result<Assistant>>;
  updateLastLogin(id: number, lastLoginAt: Date): Promise<Result<void>>;
  updateTwoFactor(id: number, enabled: boolean): Promise<Result<void>>;
  deactivate(id: number): Promise<Result<void>>;
  getProfile(id: number): Promise<Result<AssistantProfileDto | null>>;
}
