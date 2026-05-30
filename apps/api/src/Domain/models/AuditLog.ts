import type { AuditAction } from "../../Infrastructure/db/schema/audit.schema";

export class AuditLog {
  id!: number;
  actorId!: number;
  actorRole!: string;
  facultyId!: number | null;
  action!: AuditAction;
  entityType!: string | null;
  entityId!: number | null;
  meta!: string | null;
  createdAt!: Date;
}
