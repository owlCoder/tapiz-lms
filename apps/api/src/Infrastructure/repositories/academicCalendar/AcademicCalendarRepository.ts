import { and, asc, eq, gt, lt, ne } from "drizzle-orm";
import { getDb } from "../../db/index";
import {
  academicCalendarBlackouts,
  academicCalendarCategories,
  academicCalendarPeriods,
} from "../../db/schema/academicCalendar.schema";
import type {
  AcademicCalendar,
  AcademicCalendarBlackout,
  AcademicCalendarCategory,
  AcademicCalendarPeriod,
  AcademicCalendarScope,
} from "../../../Domain/models/AcademicCalendar";
import type {
  AcademicCalendarBlackoutInput,
  AcademicCalendarCategoryInput,
  AcademicCalendarPeriodInput,
  CalendarTenant,
} from "../../../Domain/dto/academicCalendar/AcademicCalendarDto";
import type { IAcademicCalendarRepository } from "../../../Domain/repositories/academicCalendar/IAcademicCalendarRepository";
import type { AcademicCalendarImportSnapshot } from "../../../Domain/dto/academicCalendar/AcademicCalendarImportDto";
import { ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

const periodScope = (scope: AcademicCalendarScope) =>
  and(
    eq(academicCalendarPeriods.scopeType, scope.type),
    eq(academicCalendarPeriods.scopeId, scope.id),
  );
const blackoutScope = (scope: AcademicCalendarScope) =>
  and(
    eq(academicCalendarBlackouts.scopeType, scope.type),
    eq(academicCalendarBlackouts.scopeId, scope.id),
  );
const periodModel = (
  row: typeof academicCalendarPeriods.$inferSelect,
): AcademicCalendarPeriod => ({
  id: row.id,
  scope: {
    type: row.scopeType as AcademicCalendarScope["type"],
    id: row.scopeId,
  },
  academicYear: row.academicYear,
  kind: row.kind as AcademicCalendarPeriod["kind"],
  categoryKey: row.categoryKey ?? row.kind,
  name: row.name,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
const blackoutModel = (
  row: typeof academicCalendarBlackouts.$inferSelect,
): AcademicCalendarBlackout => ({
  id: row.id,
  scope: {
    type: row.scopeType as AcademicCalendarScope["type"],
    id: row.scopeId,
  },
  name: row.name,
  reason: row.reason,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});
const categoryModel = (
  row: typeof academicCalendarCategories.$inferSelect,
): AcademicCalendarCategory => ({
  key: row.key,
  label: row.label,
  color: row.color,
  sortOrder: row.sortOrder,
  isCustom: ![
    "semester",
    "teaching",
    "non_working",
    "make_up",
    "exam",
    "important",
    "custom",
  ].includes(row.key),
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

async function dbTry<T>(
  operation: string,
  work: () => Promise<T>,
): Promise<Result<T>> {
  try {
    return Ok(await work());
  } catch (cause) {
    const code = (cause as { code?: string }).code;
    return ErrCodeFrom(
      code === "23P01" || code === "23505"
        ? MessageCode.RESOURCE_BOOKING_CONFLICT
        : MessageCode.INTERNAL_ERROR,
      cause,
      { operation },
    );
  }
}

export class AcademicCalendarRepository implements IAcademicCalendarRepository {
  async list(
    tenant: CalendarTenant,
    scope: AcademicCalendarScope,
    range: { startsAt?: Date; endsAt?: Date; academicYear?: string },
  ): Promise<Result<AcademicCalendar>> {
    const db = getDb(tenant);
    return dbTry("AcademicCalendarRepository.list", async () => {
      const periods = [periodScope(scope)];
      const blackouts = [blackoutScope(scope)];
      if (range.academicYear)
        periods.push(
          eq(academicCalendarPeriods.academicYear, range.academicYear),
        );
      if (range.startsAt) {
        periods.push(gt(academicCalendarPeriods.endsAt, range.startsAt));
        blackouts.push(gt(academicCalendarBlackouts.endsAt, range.startsAt));
      }
      if (range.endsAt) {
        periods.push(lt(academicCalendarPeriods.startsAt, range.endsAt));
        blackouts.push(lt(academicCalendarBlackouts.startsAt, range.endsAt));
      }
      const [periodRows, blackoutRows] = await Promise.all([
        db
          .select()
          .from(academicCalendarPeriods)
          .where(and(...periods))
          .orderBy(asc(academicCalendarPeriods.startsAt)),
        db
          .select()
          .from(academicCalendarBlackouts)
          .where(and(...blackouts))
          .orderBy(asc(academicCalendarBlackouts.startsAt)),
      ]);
      const categoryRows =
        scope.type === "faculty"
          ? await db
              .select()
              .from(academicCalendarCategories)
              .where(eq(academicCalendarCategories.facultyId, scope.id))
              .orderBy(
                asc(academicCalendarCategories.sortOrder),
                asc(academicCalendarCategories.key),
              )
          : [];
      return {
        scope,
        periods: periodRows.map(periodModel),
        blackouts: blackoutRows.map(blackoutModel),
        categories: categoryRows.map(categoryModel),
      };
    });
  }

  async findPeriod(tenant: CalendarTenant, id: number) {
    return dbTry("AcademicCalendarRepository.findPeriod", async () => {
      const [row] = await getDb(tenant)
        .select()
        .from(academicCalendarPeriods)
        .where(eq(academicCalendarPeriods.id, id))
        .limit(1);
      return row ? periodModel(row) : null;
    });
  }
  async findBlackout(tenant: CalendarTenant, id: number) {
    return dbTry("AcademicCalendarRepository.findBlackout", async () => {
      const [row] = await getDb(tenant)
        .select()
        .from(academicCalendarBlackouts)
        .where(eq(academicCalendarBlackouts.id, id))
        .limit(1);
      return row ? blackoutModel(row) : null;
    });
  }

  async findOverlappingPeriod(
    tenant: CalendarTenant,
    input: AcademicCalendarPeriodInput,
    excludeId?: number,
  ) {
    return dbTry(
      "AcademicCalendarRepository.findOverlappingPeriod",
      async () => {
        const conditions = [
          periodScope(input.scope),
          eq(academicCalendarPeriods.kind, input.kind),
          lt(academicCalendarPeriods.startsAt, input.endsAt),
          gt(academicCalendarPeriods.endsAt, input.startsAt),
        ];
        if (excludeId !== undefined)
          conditions.push(ne(academicCalendarPeriods.id, excludeId));
        const [row] = await getDb(tenant)
          .select()
          .from(academicCalendarPeriods)
          .where(and(...conditions))
          .limit(1);
        return row ? periodModel(row) : null;
      },
    );
  }
  async findOverlappingBlackout(
    tenant: CalendarTenant,
    input: AcademicCalendarBlackoutInput,
    excludeId?: number,
  ) {
    return dbTry(
      "AcademicCalendarRepository.findOverlappingBlackout",
      async () => {
        const conditions = [
          blackoutScope(input.scope),
          lt(academicCalendarBlackouts.startsAt, input.endsAt),
          gt(academicCalendarBlackouts.endsAt, input.startsAt),
        ];
        if (excludeId !== undefined)
          conditions.push(ne(academicCalendarBlackouts.id, excludeId));
        const [row] = await getDb(tenant)
          .select()
          .from(academicCalendarBlackouts)
          .where(and(...conditions))
          .limit(1);
        return row ? blackoutModel(row) : null;
      },
    );
  }

  async createPeriod(
    tenant: CalendarTenant,
    input: AcademicCalendarPeriodInput,
  ) {
    return dbTry("AcademicCalendarRepository.createPeriod", async () => {
      const [row] = await getDb(tenant)
        .insert(academicCalendarPeriods)
        .values({
          scopeType: input.scope.type,
          scopeId: input.scope.id,
          academicYear: input.academicYear,
          kind: input.kind,
          categoryKey: input.categoryKey ?? input.kind,
          name: input.name.trim(),
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          createdByUserId: input.actorId,
          updatedByUserId: input.actorId,
        })
        .returning();
      return periodModel(row);
    });
  }
  async updatePeriod(
    tenant: CalendarTenant,
    id: number,
    input: Partial<Omit<AcademicCalendarPeriodInput, "scope" | "actorId">> & {
      actorId: number;
    },
  ) {
    return dbTry("AcademicCalendarRepository.updatePeriod", async () => {
      const [row] = await getDb(tenant)
        .update(academicCalendarPeriods)
        .set({
          ...(input.academicYear !== undefined
            ? { academicYear: input.academicYear }
            : {}),
          ...(input.kind !== undefined ? { kind: input.kind } : {}),
          ...(input.categoryKey !== undefined
            ? { categoryKey: input.categoryKey }
            : {}),
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
          ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
          updatedByUserId: input.actorId,
          updatedAt: new Date(),
        })
        .where(eq(academicCalendarPeriods.id, id))
        .returning();
      return row ? periodModel(row) : null;
    });
  }
  async deletePeriod(tenant: CalendarTenant, id: number) {
    return dbTry(
      "AcademicCalendarRepository.deletePeriod",
      async () =>
        (
          await getDb(tenant)
            .delete(academicCalendarPeriods)
            .where(eq(academicCalendarPeriods.id, id))
            .returning({ id: academicCalendarPeriods.id })
        ).length > 0,
    );
  }
  async createBlackout(
    tenant: CalendarTenant,
    input: AcademicCalendarBlackoutInput,
  ) {
    return dbTry("AcademicCalendarRepository.createBlackout", async () => {
      const [row] = await getDb(tenant)
        .insert(academicCalendarBlackouts)
        .values({
          scopeType: input.scope.type,
          scopeId: input.scope.id,
          name: input.name.trim(),
          reason: input.reason?.trim() || null,
          startsAt: input.startsAt,
          endsAt: input.endsAt,
          createdByUserId: input.actorId,
          updatedByUserId: input.actorId,
        })
        .returning();
      return blackoutModel(row);
    });
  }
  async updateBlackout(
    tenant: CalendarTenant,
    id: number,
    input: Partial<Omit<AcademicCalendarBlackoutInput, "scope" | "actorId">> & {
      actorId: number;
    },
  ) {
    return dbTry("AcademicCalendarRepository.updateBlackout", async () => {
      const [row] = await getDb(tenant)
        .update(academicCalendarBlackouts)
        .set({
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.reason !== undefined
            ? { reason: input.reason?.trim() || null }
            : {}),
          ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
          ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
          updatedByUserId: input.actorId,
          updatedAt: new Date(),
        })
        .where(eq(academicCalendarBlackouts.id, id))
        .returning();
      return row ? blackoutModel(row) : null;
    });
  }
  async deleteBlackout(tenant: CalendarTenant, id: number) {
    return dbTry(
      "AcademicCalendarRepository.deleteBlackout",
      async () =>
        (
          await getDb(tenant)
            .delete(academicCalendarBlackouts)
            .where(eq(academicCalendarBlackouts.id, id))
            .returning({ id: academicCalendarBlackouts.id })
        ).length > 0,
    );
  }

  async listCategories(tenant: CalendarTenant, facultyId: number) {
    return dbTry("AcademicCalendarRepository.listCategories", async () =>
      (
        await getDb(tenant)
          .select()
          .from(academicCalendarCategories)
          .where(eq(academicCalendarCategories.facultyId, facultyId))
          .orderBy(
            asc(academicCalendarCategories.sortOrder),
            asc(academicCalendarCategories.key),
          )
      ).map(categoryModel),
    );
  }
  async upsertCategory(
    tenant: CalendarTenant,
    input: AcademicCalendarCategoryInput,
  ) {
    return dbTry("AcademicCalendarRepository.upsertCategory", async () => {
      const [row] = await getDb(tenant)
        .insert(academicCalendarCategories)
        .values({
          facultyId: input.facultyId,
          key: input.key,
          label: input.label.trim(),
          color: input.color.toUpperCase(),
          sortOrder: input.sortOrder,
          createdByUserId: input.actorId,
          updatedByUserId: input.actorId,
        })
        .onConflictDoUpdate({
          target: [
            academicCalendarCategories.facultyId,
            academicCalendarCategories.key,
          ],
          set: {
            label: input.label.trim(),
            color: input.color.toUpperCase(),
            sortOrder: input.sortOrder,
            updatedByUserId: input.actorId,
            updatedAt: new Date(),
          },
        })
        .returning();
      return categoryModel(row);
    });
  }
  async deleteCategory(tenant: CalendarTenant, facultyId: number, key: string) {
    return dbTry(
      "AcademicCalendarRepository.deleteCategory",
      async () =>
        (
          await getDb(tenant)
            .delete(academicCalendarCategories)
            .where(
              and(
                eq(academicCalendarCategories.facultyId, facultyId),
                eq(academicCalendarCategories.key, key),
              ),
            )
            .returning({ id: academicCalendarCategories.id })
        ).length > 0,
    );
  }

  async snapshot(
    tenant: CalendarTenant,
    facultyId: number,
    academicYear: string,
  ) {
    return dbTry("AcademicCalendarRepository.snapshot", async () => {
      const start = new Date(`${academicYear.slice(0, 4)}-09-01T00:00:00.000Z`);
      const end = new Date(`${academicYear.slice(5)}-09-01T00:00:00.000Z`);
      const db = getDb(tenant);
      const [periodRows, blackoutRows, categoryRows] = await Promise.all([
        db
          .select()
          .from(academicCalendarPeriods)
          .where(
            and(
              eq(academicCalendarPeriods.scopeType, "faculty"),
              eq(academicCalendarPeriods.scopeId, facultyId),
              eq(academicCalendarPeriods.academicYear, academicYear),
            ),
          )
          .orderBy(asc(academicCalendarPeriods.startsAt)),
        db
          .select()
          .from(academicCalendarBlackouts)
          .where(
            and(
              eq(academicCalendarBlackouts.scopeType, "faculty"),
              eq(academicCalendarBlackouts.scopeId, facultyId),
              lt(academicCalendarBlackouts.startsAt, end),
              gt(academicCalendarBlackouts.endsAt, start),
            ),
          )
          .orderBy(asc(academicCalendarBlackouts.startsAt)),
        db
          .select()
          .from(academicCalendarCategories)
          .where(eq(academicCalendarCategories.facultyId, facultyId))
          .orderBy(
            asc(academicCalendarCategories.sortOrder),
            asc(academicCalendarCategories.key),
          ),
      ]);
      return {
        scope: { type: "faculty" as const, id: facultyId },
        periods: periodRows.map(periodModel),
        blackouts: blackoutRows.map(blackoutModel),
        categories: categoryRows.map(categoryModel),
      };
    });
  }

  async importSnapshot(
    tenant: CalendarTenant,
    facultyId: number,
    academicYear: string,
    snapshot: AcademicCalendarImportSnapshot,
    actorId: number,
  ) {
    return dbTry("AcademicCalendarRepository.importSnapshot", async () => {
      const database = getDb(tenant);
      await database.transaction(async (tx) => {
        for (const category of snapshot.categories) {
          await tx
            .insert(academicCalendarCategories)
            .values({
              facultyId,
              key: category.key,
              label: category.label,
              color: category.color,
              sortOrder: category.sortOrder,
              createdByUserId: actorId,
              updatedByUserId: actorId,
            })
            .onConflictDoUpdate({
              target: [
                academicCalendarCategories.facultyId,
                academicCalendarCategories.key,
              ],
              set: {
                label: category.label,
                color: category.color,
                sortOrder: category.sortOrder,
                updatedByUserId: actorId,
                updatedAt: new Date(),
              },
            });
        }
        for (const item of snapshot.periods) {
          if (item.recordType === "period" && item.startsAt && item.endsAt)
            await tx
              .insert(academicCalendarPeriods)
              .values({
                scopeType: "faculty",
                scopeId: facultyId,
                academicYear,
                kind: item.kind,
                categoryKey: item.categoryKey,
                name: item.name,
                startsAt: item.startsAt,
                endsAt: item.endsAt,
                createdByUserId: actorId,
                updatedByUserId: actorId,
              });
          else if (
            item.recordType === "blackout" &&
            item.startsAt &&
            item.endsAt
          )
            await tx
              .insert(academicCalendarBlackouts)
              .values({
                scopeType: "faculty",
                scopeId: facultyId,
                name: item.name,
                reason: item.reason,
                startsAt: item.startsAt,
                endsAt: item.endsAt,
                createdByUserId: actorId,
                updatedByUserId: actorId,
              });
        }
      });
      const result = await this.snapshot(tenant, facultyId, academicYear);
      if (!result.ok) throw new Error("Snapshot read failed");
      return result.value;
    });
  }

  async copySnapshot(
    tenant: CalendarTenant,
    facultyId: number,
    sourceAcademicYear: string,
    targetAcademicYear: string,
    actorId: number,
  ) {
    return dbTry("AcademicCalendarRepository.copySnapshot", async () => {
      const source = await this.snapshot(tenant, facultyId, sourceAcademicYear);
      if (!source.ok) throw new Error("Source snapshot read failed");
      const shift = (date: Date) => {
        const result = new Date(date);
        result.setUTCFullYear(result.getUTCFullYear() + 1);
        return result;
      };
      const database = getDb(tenant);
      await database.transaction(async (tx) => {
        for (const category of source.value.categories.filter(
          (item) => item.isCustom,
        ))
          await tx
            .insert(academicCalendarCategories)
            .values({
              facultyId,
              key: category.key,
              label: category.label,
              color: category.color,
              sortOrder: category.sortOrder,
              createdByUserId: actorId,
              updatedByUserId: actorId,
            })
            .onConflictDoUpdate({
              target: [
                academicCalendarCategories.facultyId,
                academicCalendarCategories.key,
              ],
              set: {
                label: category.label,
                color: category.color,
                sortOrder: category.sortOrder,
                updatedByUserId: actorId,
                updatedAt: new Date(),
              },
            });
        for (const item of source.value.periods)
          await tx
            .insert(academicCalendarPeriods)
            .values({
              scopeType: "faculty",
              scopeId: facultyId,
              academicYear: targetAcademicYear,
              kind: item.kind,
              categoryKey: item.categoryKey,
              name: item.name,
              startsAt: shift(item.startsAt),
              endsAt: shift(item.endsAt),
              createdByUserId: actorId,
              updatedByUserId: actorId,
            });
        for (const item of source.value.blackouts)
          await tx
            .insert(academicCalendarBlackouts)
            .values({
              scopeType: "faculty",
              scopeId: facultyId,
              name: item.name,
              reason: item.reason,
              startsAt: shift(item.startsAt),
              endsAt: shift(item.endsAt),
              createdByUserId: actorId,
              updatedByUserId: actorId,
            });
      });
      const result = await this.snapshot(tenant, facultyId, targetAcademicYear);
      if (!result.ok) throw new Error("Template read failed");
      return result.value;
    });
  }
}
