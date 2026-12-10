import { and, asc, eq, exists, gte, lte, or } from "drizzle-orm";
import { getDb } from "../../db/index";
import { releaseCalendarEntries } from "../../db/schema/releaseCalendar.schema";
import { subjects, subjectAssistants } from "../../db/schema/subject.schema";
import { assistants } from "../../db/schema/auth.schema";
import { materials } from "../../db/schema/material.schema";
import { posts } from "../../db/schema/post.schema";
import { forms } from "../../db/schema/form.schema";
import { quizzes, practicalActivities } from "../../db/schema/knowledge.schema";
import { documents } from "../../db/schema/document.schema";
import { decks } from "../../db/schema/deck.schema";
import type { ReleaseCalendarEntry, ReleaseContentOption, ReleaseContentType } from "../../../Domain/models/ReleaseCalendar";
import type { IReleaseCalendarRepository, ReleaseCalendarActor, ReleaseCalendarInput } from "../../../Domain/repositories/releaseCalendar/IReleaseCalendarRepository";
import type { CalendarTenant } from "../../../Domain/repositories/academicCalendar/IAcademicCalendarRepository";
import { ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { isDuplicateKeyError } from "../../../shared/databaseErrors";

const model = (row: typeof releaseCalendarEntries.$inferSelect): ReleaseCalendarEntry => ({ ...row, contentType: row.contentType as ReleaseContentType });

function subjectFilter(actor: ReleaseCalendarActor) {
  if (actor.role === "super_admin") return undefined;
  if (actor.role === "faculty_manager") return eq(assistants.facultyId, actor.facultyId ?? -1);
  if (actor.role !== "assistant") return eq(assistants.id, -1);
  return or(
    eq(subjects.assistant_id, actor.id),
    exists(
      getDb({ universityId: actor.universityId, facultyId: actor.facultyId }).select({ id: subjectAssistants.id })
        .from(subjectAssistants)
        .where(and(eq(subjectAssistants.subject_id, subjects.id), eq(subjectAssistants.assistant_id, actor.id))),
    ),
  );
}

async function dbTry<T>(operation: string, work: () => Promise<T>): Promise<Result<T>> {
  try { return Ok(await work()); } catch (cause) { return ErrCodeFrom(isDuplicateKeyError(cause) ? MessageCode.RESOURCE_BOOKING_CONFLICT : MessageCode.INTERNAL_ERROR, cause, { operation }); }
}

export class ReleaseCalendarRepository implements IReleaseCalendarRepository {
  async list(tenant: CalendarTenant, actor: ReleaseCalendarActor, range: { startsAt: Date; endsAt: Date; subjectId?: number }) {
    return dbTry("ReleaseCalendarRepository.list", async () => {
      const db = getDb(tenant);
      const rows = await db.select({ entry: releaseCalendarEntries }).from(releaseCalendarEntries).innerJoin(subjects, eq(releaseCalendarEntries.subjectId, subjects.id)).innerJoin(assistants, eq(subjects.assistant_id, assistants.id)).where(and(subjectFilter(actor), gte(releaseCalendarEntries.releaseAt, range.startsAt), lte(releaseCalendarEntries.releaseAt, range.endsAt), range.subjectId === undefined ? undefined : eq(releaseCalendarEntries.subjectId, range.subjectId))).orderBy(asc(releaseCalendarEntries.releaseAt), asc(releaseCalendarEntries.id));
      return rows.map(({ entry }) => model(entry));
    });
  }

  async listContent(tenant: CalendarTenant, actor: ReleaseCalendarActor, subjectId: number): Promise<Result<ReleaseContentOption[]>> {
    return dbTry("ReleaseCalendarRepository.listContent", async () => {
      const db = getDb(tenant);
      if (actor.role !== "super_admin" && actor.role !== "faculty_manager" && actor.role !== "assistant") return [];

      const scope = subjectFilter(actor);
      const subjectWhere = and(eq(subjects.id, subjectId), scope);
      if (actor.role === "assistant") {
        const [visibleSubject] = await db
          .select({ id: subjects.id })
          .from(subjects)
          .leftJoin(subjectAssistants, eq(subjectAssistants.subject_id, subjects.id))
          .where(and(subjectWhere, or(eq(subjects.assistant_id, actor.id), eq(subjectAssistants.assistant_id, actor.id))))
          .limit(1);
        if (!visibleSubject) return [];
      } else {
        const [visibleSubject] = await db
          .select({ id: subjects.id })
          .from(subjects)
          .innerJoin(assistants, eq(subjects.assistant_id, assistants.id))
          .where(subjectWhere)
          .limit(1);
        if (!visibleSubject) return [];
      }

      const [materialRows, postRows, formRows, quizRows, practicalRows, documentRows, deckRows] = await Promise.all([
        db.select({ contentId: materials.id, title: materials.title }).from(materials).where(eq(materials.subject_id, subjectId)),
        db.select({ contentId: posts.id, title: posts.title }).from(posts).where(eq(posts.subject_id, subjectId)),
        db.select({ contentId: forms.id, title: forms.title }).from(forms).where(eq(forms.subject_id, subjectId)),
        db.select({ contentId: quizzes.id, title: quizzes.title }).from(quizzes).where(eq(quizzes.subject_id, subjectId)),
        db.select({ contentId: practicalActivities.id, title: practicalActivities.title }).from(practicalActivities).where(eq(practicalActivities.subject_id, subjectId)),
        db.select({ contentId: documents.id, title: documents.title }).from(documents).where(eq(documents.subject_id, subjectId)),
        db.select({ contentId: decks.id, title: decks.title }).from(decks).where(eq(decks.subject_id, subjectId)),
      ]);

      const withType = (contentType: ReleaseContentType, rows: Array<{ contentId: number; title: string }>): ReleaseContentOption[] =>
        rows.map((row) => ({ contentType, contentId: row.contentId, subjectId, title: row.title }));

      return [
        ...withType("material", materialRows),
        ...withType("post", postRows),
        ...withType("form", formRows),
        ...withType("quiz", quizRows),
        ...withType("practical", practicalRows),
        ...withType("document", documentRows),
        ...withType("deck", deckRows),
      ].sort((a, b) => a.contentType.localeCompare(b.contentType) || a.title.localeCompare(b.title) || a.contentId - b.contentId);
    });
  }

  async findById(tenant: CalendarTenant, id: number) { return dbTry("ReleaseCalendarRepository.findById", async () => { const [row] = await getDb(tenant).select().from(releaseCalendarEntries).where(eq(releaseCalendarEntries.id, id)).limit(1); return row ? model(row) : null; }); }

  async canManageContent(tenant: CalendarTenant, actor: ReleaseCalendarActor, input: Pick<ReleaseCalendarInput, "contentType" | "contentId" | "subjectId">) {
    return dbTry("ReleaseCalendarRepository.canManageContent", async () => {
      const db = getDb(tenant);
      const scope = subjectFilter(actor);
      const subjectWhere = and(eq(subjects.id, input.subjectId), scope);
      if (actor.role !== "super_admin" && actor.role !== "faculty_manager" && actor.role !== "assistant") return false;
      if (actor.role === "assistant") {
        const [ownedOrAssigned] = await db.select({ id: subjects.id }).from(subjects).leftJoin(subjectAssistants, eq(subjectAssistants.subject_id, subjects.id)).where(and(subjectWhere, or(eq(subjects.assistant_id, actor.id), eq(subjectAssistants.assistant_id, actor.id)))).limit(1);
        if (!ownedOrAssigned) return false;
      } else {
        const [visibleSubject] = await db.select({ id: subjects.id }).from(subjects).innerJoin(assistants, eq(subjects.assistant_id, assistants.id)).where(subjectWhere).limit(1);
        if (!visibleSubject) return false;
      }
      switch (input.contentType) {
        case "material": return (await db.select({ id: materials.id }).from(materials).where(and(eq(materials.id, input.contentId), eq(materials.subject_id, input.subjectId))).limit(1)).length > 0;
        case "post": return (await db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, input.contentId), eq(posts.subject_id, input.subjectId))).limit(1)).length > 0;
        case "form": return (await db.select({ id: forms.id }).from(forms).where(and(eq(forms.id, input.contentId), eq(forms.subject_id, input.subjectId))).limit(1)).length > 0;
        case "quiz": return (await db.select({ id: quizzes.id }).from(quizzes).where(and(eq(quizzes.id, input.contentId), eq(quizzes.subject_id, input.subjectId))).limit(1)).length > 0;
        case "practical": return (await db.select({ id: practicalActivities.id }).from(practicalActivities).where(and(eq(practicalActivities.id, input.contentId), eq(practicalActivities.subject_id, input.subjectId))).limit(1)).length > 0;
        case "document": return (await db.select({ id: documents.id }).from(documents).where(and(eq(documents.id, input.contentId), eq(documents.subject_id, input.subjectId))).limit(1)).length > 0;
        case "deck": return (await db.select({ id: decks.id }).from(decks).where(and(eq(decks.id, input.contentId), eq(decks.subject_id, input.subjectId))).limit(1)).length > 0;
      }
    });
  }

  async upsert(tenant: CalendarTenant, input: ReleaseCalendarInput) { return dbTry("ReleaseCalendarRepository.upsert", async () => { const db = getDb(tenant); const title = input.title.trim(); await db.insert(releaseCalendarEntries).values({ contentType: input.contentType, contentId: input.contentId, subjectId: input.subjectId, title, releaseAt: input.releaseAt, createdByUserId: input.actorId, updatedByUserId: input.actorId }).onDuplicateKeyUpdate({ set: { subjectId: input.subjectId, title, releaseAt: input.releaseAt, updatedByUserId: input.actorId, updatedAt: new Date() } }); const [row] = await db.select().from(releaseCalendarEntries).where(and(eq(releaseCalendarEntries.contentType, input.contentType), eq(releaseCalendarEntries.contentId, input.contentId))).limit(1); if (!row) throw new Error("Upserted release calendar row could not be read"); return model(row); }); }
  async delete(tenant: CalendarTenant, id: number) { return dbTry("ReleaseCalendarRepository.delete", async () => { const result = await getDb(tenant).delete(releaseCalendarEntries).where(eq(releaseCalendarEntries.id, id)); return ((result[0] as { affectedRows?: number }).affectedRows ?? 0) > 0; }); }
}
