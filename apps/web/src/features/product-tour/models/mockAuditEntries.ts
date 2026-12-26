import type { AuditAction, AuditLogEntry } from "../../audit/models/auditModels";

const ENTRIES: { action: AuditAction; actorId: number; actorRole: string; entityType: string; entityId: number; minutesAgo: number }[] = [
  { action: "faculty_created", actorId: 1, actorRole: "superAdmin", entityType: "faculty", entityId: 12, minutesAgo: 12 },
  { action: "assistant_created", actorId: 4, actorRole: "facultyManager", entityType: "assistant", entityId: 57, minutesAgo: 68 },
  { action: "sheet_locked", actorId: 9, actorRole: "assistant", entityType: "scoreSheet", entityId: 231, minutesAgo: 145 },
  { action: "student_approved", actorId: 4, actorRole: "facultyManager", entityType: "student", entityId: 1042, minutesAgo: 260 },
  { action: "two_factor_enabled", actorId: 9, actorRole: "assistant", entityType: "assistant", entityId: 9, minutesAgo: 420 },
  { action: "department_created", actorId: 1, actorRole: "superAdmin", entityType: "department", entityId: 18, minutesAgo: 1180 },
  { action: "quiz_published", actorId: 9, actorRole: "assistant", entityType: "quiz", entityId: 76, minutesAgo: 1520 },
  { action: "faculty_created", actorId: 1, actorRole: "superAdmin", entityType: "faculty", entityId: 6, minutesAgo: 2160 },
];

export function buildMockAuditEntries(): AuditLogEntry[] {
  const now = Date.now();
  return ENTRIES.map((entry, index) => ({
    id: index + 1,
    actorId: entry.actorId,
    actorRole: entry.actorRole,
    facultyId: 6,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId,
    meta: null,
    createdAt: new Date(now - entry.minutesAgo * 60 * 1000).toISOString(),
  }));
}
