import { DataSource } from "typeorm";
import { ITwoFaRepository } from "../../Domain/repositories/ITwoFaRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

export class TwoFaRepository implements ITwoFaRepository {
  constructor(private readonly dataSource: DataSource) {}

  async cleanOldCodes(email: string): Promise<Result<void>> {
    try {
      await this.dataSource.query(
        `DELETE FROM twofa_codes WHERE email = $1 AND ("expiresAt" < NOW() OR used = TRUE)`,
        [email],
      );
      return Ok(undefined);
    } catch {
      return Err("Greška pri čišćenju 2FA kodova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveCode(email: string, code: string, expiresAt: Date): Promise<Result<void>> {
    try {
      await this.dataSource.query(
        `INSERT INTO twofa_codes (email, code, "expiresAt") VALUES ($1, $2, $3)`,
        [email, code, expiresAt],
      );
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findValidCode(email: string, code: string): Promise<Result<{ id: number } | null>> {
    try {
      const rows: any[] = await this.dataSource.query(
        `SELECT id FROM twofa_codes
         WHERE email = $1 AND code = $2 AND used = FALSE AND "expiresAt" > NOW()
         ORDER BY "createdAt" DESC LIMIT 1`,
        [email, code],
      );
      return Ok(rows.length > 0 ? { id: rows[0].id } : null);
    } catch {
      return Err("Greška pri pretrazi 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async markUsed(id: number): Promise<Result<void>> {
    try {
      await this.dataSource.query(`UPDATE twofa_codes SET used = TRUE WHERE id = $1`, [id]);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju 2FA koda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
