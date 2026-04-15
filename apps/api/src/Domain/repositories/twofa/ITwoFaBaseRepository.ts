import { Result } from "../../../core/Result";

export interface ITwoFaBaseRepository {
  cleanOldCodes(email: string): Promise<Result<void>>;
  saveCode(email: string, code: string, expiresAt: Date): Promise<Result<void>>;
  findValidCode(email: string, code: string): Promise<Result<{ id: number } | null>>;
  markUsed(id: number): Promise<Result<void>>;
}
