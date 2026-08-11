import { and, eq, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { courseDesigns, materials, practicalActivities, quizzes } from "../../db/schema";
import type { CourseDesignPlan, CourseDesignScheduleChange } from "../../../Domain/dto/courseDesign/CourseDesignDto";
import type { CourseDesignStoredState, ICourseDesignRepository } from "../../../Domain/repositories/courseDesign/ICourseDesignRepository";

const EMPTY_PLAN: CourseDesignPlan = { prerequisites: [], estimates: [], scheduleChanges: [] };

export class CourseDesignRepository implements ICourseDesignRepository {
  constructor(private readonly db: Db) {}

  async get(subjectId: number): Promise<CourseDesignStoredState> {
    const [row] = await this.db.select().from(courseDesigns).where(eq(courseDesigns.subjectId, subjectId)).limit(1);
    return row ? mapState(row) : { publishedPlan: EMPTY_PLAN, draftPlan: null, draftBaseVersion: null, version: 1, draftUpdatedAt: null };
  }

  async saveDraft(subjectId: number, assistantId: number, baseVersion: number, plan: CourseDesignPlan): Promise<CourseDesignStoredState | null> {
    return this.db.transaction(async (tx) => {
      await tx.insert(courseDesigns).values({ subjectId }).onConflictDoNothing();
      const now = new Date();
      const [row] = await tx.update(courseDesigns).set({
        draftPlan: plan,
        draftBaseVersion: baseVersion,
        draftAssistantId: assistantId,
        draftUpdatedAt: now,
        updatedAt: now,
      }).where(and(eq(courseDesigns.subjectId, subjectId), eq(courseDesigns.version, baseVersion))).returning();
      return row ? mapState(row) : null;
    });
  }

  async discardDraft(subjectId: number): Promise<void> {
    await this.db.update(courseDesigns).set({
      draftPlan: null,
      draftBaseVersion: null,
      draftAssistantId: null,
      draftUpdatedAt: null,
      updatedAt: new Date(),
    }).where(eq(courseDesigns.subjectId, subjectId));
  }

  async publish(subjectId: number, assistantId: number): Promise<CourseDesignStoredState | null> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`SELECT subject_id FROM course_designs WHERE subject_id = ${subjectId} FOR UPDATE`);
      const [row] = await tx.select().from(courseDesigns).where(eq(courseDesigns.subjectId, subjectId)).limit(1);
      if (!row?.draftPlan || row.draftBaseVersion !== row.version) return null;

      for (const change of row.draftPlan.scheduleChanges) {
        const applied = await applyScheduleChange(tx, subjectId, change);
        if (!applied) throw new Error(`Course design node does not belong to subject: ${change.nodeKey}`);
      }

      const publishedPlan: CourseDesignPlan = {
        prerequisites: row.draftPlan.prerequisites,
        estimates: row.draftPlan.estimates,
        scheduleChanges: [],
      };
      const now = new Date();
      const [updated] = await tx.update(courseDesigns).set({
        publishedPlan,
        draftPlan: null,
        draftBaseVersion: null,
        draftAssistantId: null,
        draftUpdatedAt: null,
        version: row.version + 1,
        publishedAt: now,
        updatedAt: now,
      }).where(and(eq(courseDesigns.subjectId, subjectId), eq(courseDesigns.version, row.version))).returning();
      void assistantId;
      return updated ? mapState(updated) : null;
    });
  }
}

async function applyScheduleChange(db: Pick<Db, "update">, subjectId: number, change: CourseDesignScheduleChange): Promise<boolean> {
  const [kind, rawId] = change.nodeKey.split(":");
  const id = Number(rawId);
  const availableFrom = change.availableFrom === undefined ? undefined : toDate(change.availableFrom);
  const availableUntil = change.availableUntil === undefined ? undefined : toDate(change.availableUntil);

  if (kind === "material") {
    const values: Partial<typeof materials.$inferInsert> = {};
    if (availableFrom !== undefined) values.publishAt = availableFrom;
    if (availableUntil !== undefined) values.expiresAt = availableUntil;
    const rows = await db.update(materials).set({ ...values, updatedAt: new Date() })
      .where(and(eq(materials.id, id), eq(materials.subject_id, subjectId))).returning({ id: materials.id });
    return rows.length === 1;
  }
  if (kind === "quiz") {
    const values: Partial<typeof quizzes.$inferInsert> = {};
    if (availableFrom !== undefined) values.opensAt = availableFrom;
    if (availableUntil !== undefined) values.closesAt = availableUntil;
    const rows = await db.update(quizzes).set({ ...values, updatedAt: new Date() })
      .where(and(eq(quizzes.id, id), eq(quizzes.subject_id, subjectId))).returning({ id: quizzes.id });
    return rows.length === 1;
  }
  if (kind === "activity") {
    const values: Partial<typeof practicalActivities.$inferInsert> = {};
    if (availableFrom !== undefined) values.visibleFrom = availableFrom;
    if (availableUntil !== undefined) values.uploadsCloseAt = availableUntil;
    const rows = await db.update(practicalActivities).set({ ...values, updatedAt: new Date() })
      .where(and(eq(practicalActivities.id, id), eq(practicalActivities.subject_id, subjectId))).returning({ id: practicalActivities.id });
    return rows.length === 1;
  }
  return kind === "syllabus" && change.availableFrom === undefined && change.availableUntil === undefined;
}

function toDate(value: string | null): Date | null {
  return value === null ? null : new Date(value);
}

function mapState(row: typeof courseDesigns.$inferSelect): CourseDesignStoredState {
  return {
    publishedPlan: row.publishedPlan,
    draftPlan: row.draftPlan ?? null,
    draftBaseVersion: row.draftBaseVersion ?? null,
    version: row.version,
    draftUpdatedAt: row.draftUpdatedAt ?? null,
  };
}
