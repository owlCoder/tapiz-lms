import type {
  AcademicCalendarBlackoutInput,
  AcademicCalendarCategoryInput,
  AcademicCalendarPeriodInput,
} from "../../../Domain/dto/academicCalendar/AcademicCalendarDto";
import type { IAcademicCalendarRepository } from "../../../Domain/repositories/academicCalendar/IAcademicCalendarRepository";
import type {
  AcademicCalendar,
  AcademicCalendarBlackout,
  AcademicCalendarCategory,
  AcademicCalendarPeriod,
  AcademicCalendarScope,
} from "../../../Domain/models/AcademicCalendar";
import {
  actorTenant,
  type AcademicCalendarActor,
  type AcademicCalendarBlackoutPatch,
  type AcademicCalendarPeriodPatch,
  type IAcademicCalendarService,
} from "../../../Domain/services/academicCalendar/IAcademicCalendarService";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  canManageScope,
  canReadScope,
  validAcademicYear,
  validDateRange,
} from "./academicCalendarRules";
import { DEFAULT_ACADEMIC_CALENDAR_CATEGORIES } from "./academicCalendarCategories";
import { parseAcademicCalendarCsv } from "./academicCalendarCsv";

const invalid = () => ErrCode(MessageCode.INVALID_REQUEST);
const denied = () => ErrCode(MessageCode.ACCESS_DENIED);

export class AcademicCalendarService implements IAcademicCalendarService {
  constructor(private readonly repo: IAcademicCalendarRepository) {}

  async list(
    actor: AcademicCalendarActor,
    scope: AcademicCalendarScope,
    range: { startsAt?: Date; endsAt?: Date; academicYear?: string },
  ): Promise<Result<AcademicCalendar>> {
    if (
      !canReadScope(actor, scope) ||
      (range.startsAt && !Number.isFinite(range.startsAt.getTime())) ||
      (range.endsAt && !Number.isFinite(range.endsAt.getTime())) ||
      (range.startsAt && range.endsAt && range.startsAt >= range.endsAt)
    )
      return Promise.resolve(invalid());
    const result = await this.repo.list(actorTenant(actor), scope, range);
    if (!result.ok || scope.type !== "faculty") return result;
    return Ok({
      ...result.value,
      categories: this.withDefaultCategories(result.value.categories),
    });
  }

  async createPeriod(
    actor: AcademicCalendarActor,
    input: Omit<AcademicCalendarPeriodInput, "actorId">,
  ): Promise<Result<AcademicCalendarPeriod>> {
    if (!canManageScope(actor, input.scope)) return denied();
    if (
      !validDateRange(input.startsAt, input.endsAt) ||
      input.name.trim() === "" ||
      !validAcademicYear(input.academicYear)
    )
      return invalid();
    const overlap = await this.repo.findOverlappingPeriod(actorTenant(actor), {
      ...input,
      actorId: actor.sub,
    });
    if (!overlap.ok) return overlap;
    if (overlap.value) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);
    return this.repo.createPeriod(actorTenant(actor), {
      ...input,
      actorId: actor.sub,
      name: input.name.trim(),
      academicYear: input.academicYear.trim(),
    });
  }

  async updatePeriod(
    actor: AcademicCalendarActor,
    id: number,
    patch: AcademicCalendarPeriodPatch,
  ): Promise<Result<AcademicCalendarPeriod>> {
    const existing = await this.repo.findPeriod(actorTenant(actor), id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    if (!canManageScope(actor, existing.value.scope)) return denied();
    const next = {
      ...existing.value,
      academicYear: patch.academicYear ?? existing.value.academicYear,
      kind: patch.kind ?? existing.value.kind,
      categoryKey: patch.categoryKey ?? existing.value.categoryKey,
      name: patch.name ?? existing.value.name,
      startsAt: patch.startsAt ?? existing.value.startsAt,
      endsAt: patch.endsAt ?? existing.value.endsAt,
    };
    if (
      !validDateRange(next.startsAt, next.endsAt) ||
      next.name.trim() === "" ||
      !validAcademicYear(next.academicYear)
    )
      return invalid();
    const overlap = await this.repo.findOverlappingPeriod(
      actorTenant(actor),
      { ...next, actorId: actor.sub },
      id,
    );
    if (!overlap.ok) return overlap;
    if (overlap.value) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);
    const result = await this.repo.updatePeriod(actorTenant(actor), id, {
      ...patch,
      actorId: actor.sub,
    });
    if (!result.ok) return result;
    return result.value
      ? Ok(result.value)
      : ErrCode(MessageCode.RESOURCE_NOT_FOUND);
  }

  async deletePeriod(
    actor: AcademicCalendarActor,
    id: number,
  ): Promise<Result<void>> {
    const existing = await this.repo.findPeriod(actorTenant(actor), id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    if (!canManageScope(actor, existing.value.scope)) return denied();
    const result = await this.repo.deletePeriod(actorTenant(actor), id);
    return result.ok
      ? result.value
        ? Ok(undefined)
        : ErrCode(MessageCode.RESOURCE_NOT_FOUND)
      : result;
  }

  async createBlackout(
    actor: AcademicCalendarActor,
    input: Omit<AcademicCalendarBlackoutInput, "actorId">,
  ): Promise<Result<AcademicCalendarBlackout>> {
    if (!canManageScope(actor, input.scope)) return denied();
    if (
      !validDateRange(input.startsAt, input.endsAt) ||
      input.name.trim() === ""
    )
      return invalid();
    const overlap = await this.repo.findOverlappingBlackout(
      actorTenant(actor),
      { ...input, actorId: actor.sub },
    );
    if (!overlap.ok) return overlap;
    if (overlap.value) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);
    return this.repo.createBlackout(actorTenant(actor), {
      ...input,
      actorId: actor.sub,
      name: input.name.trim(),
    });
  }

  async updateBlackout(
    actor: AcademicCalendarActor,
    id: number,
    patch: AcademicCalendarBlackoutPatch,
  ): Promise<Result<AcademicCalendarBlackout>> {
    const existing = await this.repo.findBlackout(actorTenant(actor), id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    if (!canManageScope(actor, existing.value.scope)) return denied();
    const next = {
      ...existing.value,
      name: patch.name ?? existing.value.name,
      reason: patch.reason === undefined ? existing.value.reason : patch.reason,
      startsAt: patch.startsAt ?? existing.value.startsAt,
      endsAt: patch.endsAt ?? existing.value.endsAt,
    };
    if (!validDateRange(next.startsAt, next.endsAt) || next.name.trim() === "")
      return invalid();
    const overlap = await this.repo.findOverlappingBlackout(
      actorTenant(actor),
      { ...next, actorId: actor.sub },
      id,
    );
    if (!overlap.ok) return overlap;
    if (overlap.value) return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);
    const result = await this.repo.updateBlackout(actorTenant(actor), id, {
      ...patch,
      actorId: actor.sub,
    });
    if (!result.ok) return result;
    return result.value
      ? Ok(result.value)
      : ErrCode(MessageCode.RESOURCE_NOT_FOUND);
  }

  async deleteBlackout(
    actor: AcademicCalendarActor,
    id: number,
  ): Promise<Result<void>> {
    const existing = await this.repo.findBlackout(actorTenant(actor), id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.RESOURCE_NOT_FOUND);
    if (!canManageScope(actor, existing.value.scope)) return denied();
    const result = await this.repo.deleteBlackout(actorTenant(actor), id);
    return result.ok
      ? result.value
        ? Ok(undefined)
        : ErrCode(MessageCode.RESOURCE_NOT_FOUND)
      : result;
  }

  async listCategories(
    actor: AcademicCalendarActor,
    facultyId: number,
  ): Promise<Result<AcademicCalendarCategory[]>> {
    if (!this.canReadFaculty(actor, facultyId)) return denied();
    const result = await this.repo.listCategories(
      actorTenant(actor),
      facultyId,
    );
    return result.ok ? Ok(this.withDefaultCategories(result.value)) : result;
  }

  async upsertCategory(
    actor: AcademicCalendarActor,
    input: Omit<AcademicCalendarCategoryInput, "actorId">,
  ): Promise<Result<AcademicCalendarCategory>> {
    if (!this.canManageFaculty(actor, input.facultyId)) return denied();
    if (
      !/^[a-z][a-z0-9_-]{1,59}$/.test(input.key) ||
      input.label.trim() === "" ||
      input.label.trim().length > 80 ||
      !/^#[0-9a-f]{6}$/i.test(input.color) ||
      !Number.isInteger(input.sortOrder) ||
      input.sortOrder < 0 ||
      input.sortOrder > 999
    )
      return invalid();
    return this.repo.upsertCategory(actorTenant(actor), {
      ...input,
      label: input.label.trim(),
      color: input.color.toUpperCase(),
      actorId: actor.sub,
    });
  }

  async deleteCategory(
    actor: AcademicCalendarActor,
    facultyId: number,
    key: string,
  ): Promise<Result<void>> {
    if (
      !this.canManageFaculty(actor, facultyId) ||
      DEFAULT_ACADEMIC_CALENDAR_CATEGORIES.some((item) => item.key === key)
    )
      return denied();
    const result = await this.repo.deleteCategory(
      actorTenant(actor),
      facultyId,
      key,
    );
    return result.ok
      ? result.value
        ? Ok(undefined)
        : ErrCode(MessageCode.RESOURCE_NOT_FOUND)
      : result;
  }

  async exportSnapshot(
    actor: AcademicCalendarActor,
    facultyId: number,
    academicYear: string,
  ): Promise<Result<AcademicCalendar>> {
    if (
      !this.canReadFaculty(actor, facultyId) ||
      !validAcademicYear(academicYear)
    )
      return invalid();
    const result = await this.repo.snapshot(
      actorTenant(actor),
      facultyId,
      academicYear,
    );
    return result.ok
      ? Ok({
          ...result.value,
          categories: this.withDefaultCategories(result.value.categories),
        })
      : result;
  }

  async importCsv(
    actor: AcademicCalendarActor,
    facultyId: number,
    academicYear: string,
    csv: string,
  ): Promise<Result<AcademicCalendar>> {
    if (
      !this.canManageFaculty(actor, facultyId) ||
      !validAcademicYear(academicYear)
    )
      return denied();
    let snapshot: ReturnType<typeof parseAcademicCalendarCsv>;
    try {
      snapshot = parseAcademicCalendarCsv(csv, academicYear);
    } catch {
      return invalid();
    }
    if (this.hasOverlaps(snapshot))
      return ErrCode(MessageCode.RESOURCE_BOOKING_CONFLICT);
    const result = await this.repo.importSnapshot(
      actorTenant(actor),
      facultyId,
      academicYear,
      snapshot,
      actor.sub,
    );
    return result.ok
      ? Ok({
          ...result.value,
          categories: this.withDefaultCategories(result.value.categories),
        })
      : result;
  }

  async copyPreviousYear(
    actor: AcademicCalendarActor,
    facultyId: number,
    sourceAcademicYear: string,
    targetAcademicYear: string,
  ): Promise<Result<AcademicCalendar>> {
    if (
      !this.canManageFaculty(actor, facultyId) ||
      !validAcademicYear(sourceAcademicYear) ||
      !validAcademicYear(targetAcademicYear) ||
      sourceAcademicYear === targetAcademicYear ||
      Number(targetAcademicYear.slice(0, 4)) !==
        Number(sourceAcademicYear.slice(0, 4)) + 1
    )
      return invalid();
    const result = await this.repo.copySnapshot(
      actorTenant(actor),
      facultyId,
      sourceAcademicYear,
      targetAcademicYear,
      actor.sub,
    );
    return result.ok
      ? Ok({
          ...result.value,
          categories: this.withDefaultCategories(result.value.categories),
        })
      : result;
  }

  private canReadFaculty(
    actor: AcademicCalendarActor,
    facultyId: number,
  ): boolean {
    return actor.role === "super_admin" || actor.facultyId === facultyId;
  }

  private canManageFaculty(
    actor: AcademicCalendarActor,
    facultyId: number,
  ): boolean {
    return (
      actor.role === "super_admin" ||
      (actor.role === "faculty_manager" && actor.facultyId === facultyId)
    );
  }

  private withDefaultCategories(
    categories: AcademicCalendarCategory[],
  ): AcademicCalendarCategory[] {
    const existing = new Map(
      categories.map((category) => [category.key, category]),
    );
    return [
      ...DEFAULT_ACADEMIC_CALENDAR_CATEGORIES.map(
        (category) =>
          existing.get(category.key) ?? {
            ...category,
            isCustom: false,
            createdAt: null,
            updatedAt: null,
          },
      ),
      ...categories.filter(
        (category) =>
          !DEFAULT_ACADEMIC_CALENDAR_CATEGORIES.some(
            (item) => item.key === category.key,
          ),
      ),
    ];
  }

  private hasOverlaps(
    snapshot: ReturnType<typeof parseAcademicCalendarCsv>,
  ): boolean {
    const byKey = new Map<string, Array<{ startsAt: Date; endsAt: Date }>>();
    for (const item of snapshot.periods) {
      const key =
        item.recordType === "period" ? `period:${item.kind}` : "blackout";
      const entries = byKey.get(key) ?? [];
      if (
        item.startsAt &&
        item.endsAt &&
        entries.some(
          (entry) =>
            item.startsAt! < entry.endsAt && item.endsAt! > entry.startsAt,
        )
      )
        return true;
      if (item.startsAt && item.endsAt)
        entries.push({ startsAt: item.startsAt, endsAt: item.endsAt });
      byKey.set(key, entries);
    }
    return false;
  }
}
