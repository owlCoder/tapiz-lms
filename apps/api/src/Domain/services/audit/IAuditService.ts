import type { Result } from "../../../shared/result";
import type { PageResult } from "../../../shared/pagination";
import type { CreateAuditDto, AuditQueryDto, AuditLogDto } from "../../dto/audit/AuditDto";

export interface IAuditService {
  log(dto: CreateAuditDto): Promise<void>;
  getAll(query: AuditQueryDto): Promise<Result<PageResult<AuditLogDto>>>;
  getForFaculty(facultyId: number, query: AuditQueryDto): Promise<Result<PageResult<AuditLogDto>>>;
  purgeOld(): Promise<Result<number>>;
}
