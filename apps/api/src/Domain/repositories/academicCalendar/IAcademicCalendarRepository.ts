import type { Result } from "../../../shared/result";
import type {
  AcademicCalendar,
  AcademicCalendarBlackout,
  AcademicCalendarCategory,
  AcademicCalendarPeriod,
  AcademicCalendarScope,
} from "../../models/AcademicCalendar";
import type {
  AcademicCalendarBlackoutInput,
  AcademicCalendarCategoryInput,
  AcademicCalendarPeriodInput,
  CalendarTenant,
} from "../../dto/academicCalendar/AcademicCalendarDto";
import type { AcademicCalendarImportSnapshot } from "../../dto/academicCalendar/AcademicCalendarImportDto";

export type { CalendarTenant };

export interface IAcademicCalendarRepository {
  list(
    tenant: CalendarTenant,
    scope: AcademicCalendarScope,
    range: { startsAt?: Date; endsAt?: Date; academicYear?: string },
  ): Promise<Result<AcademicCalendar>>;
  findPeriod(
    tenant: CalendarTenant,
    id: number,
  ): Promise<Result<AcademicCalendarPeriod | null>>;
  findBlackout(
    tenant: CalendarTenant,
    id: number,
  ): Promise<Result<AcademicCalendarBlackout | null>>;
  findOverlappingPeriod(
    tenant: CalendarTenant,
    input: AcademicCalendarPeriodInput,
    excludeId?: number,
  ): Promise<Result<AcademicCalendarPeriod | null>>;
  findOverlappingBlackout(
    tenant: CalendarTenant,
    input: AcademicCalendarBlackoutInput,
    excludeId?: number,
  ): Promise<Result<AcademicCalendarBlackout | null>>;
  createPeriod(
    tenant: CalendarTenant,
    input: AcademicCalendarPeriodInput,
  ): Promise<Result<AcademicCalendarPeriod>>;
  updatePeriod(
    tenant: CalendarTenant,
    id: number,
    input: Partial<Omit<AcademicCalendarPeriodInput, "scope" | "actorId">> & {
      actorId: number;
    },
  ): Promise<Result<AcademicCalendarPeriod | null>>;
  deletePeriod(tenant: CalendarTenant, id: number): Promise<Result<boolean>>;
  createBlackout(
    tenant: CalendarTenant,
    input: AcademicCalendarBlackoutInput,
  ): Promise<Result<AcademicCalendarBlackout>>;
  updateBlackout(
    tenant: CalendarTenant,
    id: number,
    input: Partial<Omit<AcademicCalendarBlackoutInput, "scope" | "actorId">> & {
      actorId: number;
    },
  ): Promise<Result<AcademicCalendarBlackout | null>>;
  deleteBlackout(tenant: CalendarTenant, id: number): Promise<Result<boolean>>;
  listCategories(
    tenant: CalendarTenant,
    facultyId: number,
  ): Promise<Result<AcademicCalendarCategory[]>>;
  upsertCategory(
    tenant: CalendarTenant,
    input: AcademicCalendarCategoryInput,
  ): Promise<Result<AcademicCalendarCategory>>;
  deleteCategory(
    tenant: CalendarTenant,
    facultyId: number,
    key: string,
  ): Promise<Result<boolean>>;
  snapshot(
    tenant: CalendarTenant,
    facultyId: number,
    academicYear: string,
  ): Promise<Result<AcademicCalendar>>;
  importSnapshot(
    tenant: CalendarTenant,
    facultyId: number,
    academicYear: string,
    snapshot: AcademicCalendarImportSnapshot,
    actorId: number,
  ): Promise<Result<AcademicCalendar>>;
  copySnapshot(
    tenant: CalendarTenant,
    facultyId: number,
    sourceAcademicYear: string,
    targetAcademicYear: string,
    actorId: number,
  ): Promise<Result<AcademicCalendar>>;
}
