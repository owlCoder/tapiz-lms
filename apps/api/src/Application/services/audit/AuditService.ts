import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IAuditRepository } from "../../../Domain/repositories/audit/IAuditRepository";
import type { CreateAuditDto, AuditQueryDto, AuditLogDto } from "../../../Domain/dto/audit/AuditDto";
import type { Result } from "../../../shared/result";
import type { PageResult } from "../../../shared/pagination";

const TWO_WEEKS_MS = 14 * 24 * 60 * 60 * 1000;

export class AuditService implements IAuditService {
  constructor(private readonly repo: IAuditRepository) {}

  async log(dto: CreateAuditDto): Promise<void> {
    await this.repo.create(dto);
  }

  async getAll(query: AuditQueryDto): Promise<Result<PageResult<AuditLogDto>>> {
    return this.repo.findAll(query);
  }

  async getForFaculty(facultyId: number, query: AuditQueryDto): Promise<Result<PageResult<AuditLogDto>>> {
    return this.repo.findAll({ ...query, facultyId });
  }

  async purgeOld(): Promise<Result<number>> {
    const cutoff = new Date(Date.now() - TWO_WEEKS_MS);
    return this.repo.deleteOlderThan(cutoff);
  }
}
