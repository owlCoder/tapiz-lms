import { DataSource, Repository } from "typeorm";
import { ITwoFaBaseRepository } from "../../../Domain/repositories/twofa/ITwoFaBaseRepository";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";
import { TwoFaCode } from "../../../Domain/models/TwoFaCode";

export class TwoFaBaseRepository implements ITwoFaBaseRepository {
  private repo: Repository<TwoFaCode>;

  constructor(private readonly dataSource: DataSource) {
    this.repo = this.dataSource.getRepository(TwoFaCode);
  }

  async cleanOldCodes(email: string): Promise<Result<void>> {
    try {
      await this.repo
        .createQueryBuilder()
        .delete()
        .from(TwoFaCode)
        .where("email = :email AND (expiresAt < NOW() OR used = TRUE)", { email })
        .execute();
      return Ok(undefined);
    } catch {
      return Err("Greška pri čišćenju 2FA kodova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveCode(email: string, code: string, expiresAt: Date): Promise<Result<void>> {
    try {
      const twoFaCode = this.repo.create({ email, code, expiresAt });
      await this.repo.save(twoFaCode);
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findValidCode(email: string, code: string): Promise<Result<{ id: number } | null>> {
    try {
      const validCode = await this.repo.findOne({
        where: {
          email,
          code,
          used: false,
        },
        order: { createdAt: "DESC" },
        select: ["id"],
      });
      return Ok(validCode ? { id: validCode.id } : null);
    } catch {
      return Err("Greška pri pretrazi 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markUsed(id: number): Promise<Result<void>> {
    try {
      await this.repo.update(id, { used: true });
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
