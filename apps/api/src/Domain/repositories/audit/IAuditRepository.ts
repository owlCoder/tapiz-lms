import type { Result } from "../../../shared/result";
import type { PageResult } from "../../../shared/pagination";
import type { CreateAuditDto, AuditQueryDto, AuditLogDto } from "../../dto/audit/AuditDto";

export interface IAuditRepository {
  create(dto: CreateAuditDto): Promise<void>;
  findAll(query: AuditQueryDto): Promise<Result<PageResult<AuditLogDto>>>;
  deleteOlderThan(cutoff: Date): Promise<Result<number>>;
}
