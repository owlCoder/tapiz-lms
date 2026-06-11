import type { License } from "../../../Domain/models/License";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";

export class LicenseAuditLogger {
  constructor(private readonly auditService?: IAuditService) {}

  async log(
    actorId: number | null | undefined,
    action: Parameters<IAuditService["log"]>[0]["action"],
    license: License,
    meta?: Record<string, unknown>,
  ): Promise<void> {
    await this.auditService?.log({
      actorId: actorId ?? 0,
      actorRole: actorId ? "super_admin" : "faculty_manager",
      facultyId: license.boundType === "faculty" ? license.boundId : null,
      action,
      entityType: "license",
      entityId: license.id,
      meta: meta ? JSON.stringify(meta) : undefined,
    });
  }
}
