import type { Invoice } from "../../../Domain/models/Invoice";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";

export class BillingAuditLogger {
  constructor(private readonly auditService?: IAuditService) {}

  async log(
    actorId: number | null | undefined,
    action: Parameters<IAuditService["log"]>[0]["action"],
    invoice: Invoice,
    meta?: Record<string, unknown>,
  ): Promise<void> {
    await this.auditService?.log({
      actorId: actorId ?? 0,
      actorRole: "super_admin",
      facultyId: invoice.boundType === "faculty" ? invoice.boundId : null,
      action,
      entityType: "invoice",
      entityId: invoice.id,
      meta: meta ? JSON.stringify(meta) : undefined,
    });
  }
}
