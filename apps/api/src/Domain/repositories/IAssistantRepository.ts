import { Result } from "../../core/Result";
import { Assistant } from "../../entities/Assistant";

export interface IAssistantRepository {
  findByEmail(email: string): Promise<Result<Assistant | null>>;
  findById(id: number): Promise<Result<Assistant>>;
  save(assistant: Partial<Assistant>): Promise<Result<Assistant>>;
  update(assistant: Assistant): Promise<Result<Assistant>>;
}
