import type { Context } from "hono";
import type { CreateAuditDto } from "../../../Domain/dto/audit/AuditDto";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";

export async function logRouteAudit(
  c: Context,
  auditService: IAuditService | undefined,
  dto: Omit<CreateAuditDto, "actorId" | "actorRole">,
): Promise<void> {
  const user = c.get("user");
  await auditService?.log({
    actorId: user.sub,
    actorRole: user.role,
    ...dto,
  });
}
