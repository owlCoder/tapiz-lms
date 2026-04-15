import { ITwoFaBaseService } from "../../../Domain/services/twofa/ITwoFaBaseService";
import { ITwoFaBaseRepository } from "../../../Domain/repositories/twofa/ITwoFaBaseRepository";
import { Result } from "../../../core/Result";

export class TwoFaBaseService implements ITwoFaBaseService {
  constructor(private readonly repo: ITwoFaBaseRepository) {}

  async cleanOldCodes(email: string): Promise<Result<void>> {
    return this.repo.cleanOldCodes(email);
  }

  async saveCode(email: string, code: string, expiresAt: Date): Promise<Result<void>> {
    return this.repo.saveCode(email, code, expiresAt);
  }

  async findValidCode(email: string, code: string): Promise<Result<{ id: number } | null>> {
    return this.repo.findValidCode(email, code);
  }

  async markUsed(id: number): Promise<Result<void>> {
    return this.repo.markUsed(id);
  }
}