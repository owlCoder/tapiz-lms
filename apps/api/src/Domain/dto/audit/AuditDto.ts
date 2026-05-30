import type { AuditAction } from "../../../Infrastructure/db/schema/audit.schema";
import type { PageQuery } from "../../../shared/pagination";

export interface CreateAuditDto {
  actorId: number;
  actorRole: string;
  facultyId: number | null;
  action: AuditAction;
  entityType?: string;
  entityId?: number;
  meta?: string;
}

export interface AuditQueryDto extends PageQuery {
  universityId?: number;
  facultyId?: number;
  action?: AuditAction;
}

export interface AuditLogDto {
  id: number;
  actorId: number;
  actorRole: string;
  facultyId: number | null;
  action: AuditAction;
  entityType: string | null;
  entityId: number | null;
  meta: string | null;
  createdAt: string;
}
