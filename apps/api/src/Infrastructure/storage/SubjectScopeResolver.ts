import { eq } from "drizzle-orm";
import type { Db } from "../db/index";
import { subjects, assistants } from "../db/schema";

/**
 * Maps LMS entities to Tapiz Storage v2 scope paths (planstorage.md section 0
 * — storage understands hierarchy, never LMS entity semantics; LMS owns this
 * mapping). `subjects` has no `faculty_id` column of its own — faculty is
 * reached through the owning assistant's denormalized `facultyId` — so this
 * resolver does one join and caches the result in-process (a subject's owning
 * faculty essentially never changes; a short TTL bounds staleness after a
 * rare re-assignment without adding a cache invalidation path).
 */
export class SubjectScopeResolver {
  private readonly cache = new Map<number, { facultyId: number | null; expiresAt: number }>();
  private static readonly TTL_MS = 5 * 60 * 1000;

  constructor(private readonly db: Db) {}

  /** Returns `lms/faculty:{facultyId}/subject:{subjectId}`, or `lms/subject:{subjectId}` if the owning assistant has no faculty set. */
  async resolveSubjectScope(subjectId: number): Promise<string> {
    const facultyId = await this.resolveFacultyId(subjectId);
    return facultyId !== null ? `lms/faculty:${facultyId}/subject:${subjectId}` : `lms/subject:${subjectId}`;
  }

  private async resolveFacultyId(subjectId: number): Promise<number | null> {
    const cached = this.cache.get(subjectId);
    if (cached && cached.expiresAt > Date.now()) return cached.facultyId;

    const rows = await this.db
      .select({ facultyId: assistants.facultyId })
      .from(subjects)
      .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
      .where(eq(subjects.id, subjectId))
      .limit(1);

    const facultyId = rows[0]?.facultyId ?? null;
    this.cache.set(subjectId, { facultyId, expiresAt: Date.now() + SubjectScopeResolver.TTL_MS });
    return facultyId;
  }
}
