/**
 * Append-only audit log writer. Never update/delete audit_log rows.
 */
import { db } from "../db/client";
import { auditLog } from "../db/schema";

export async function writeAudit(entry: {
  actor: string;
  action: string;
  scope?: string | null;
  fileId?: string | null;
  detail?: Record<string, unknown>;
}): Promise<void> {
  await db.insert(auditLog).values({
    actor: entry.actor,
    action: entry.action,
    scope: entry.scope ?? null,
    fileId: entry.fileId ?? null,
    detail: entry.detail ?? {},
  });
}
