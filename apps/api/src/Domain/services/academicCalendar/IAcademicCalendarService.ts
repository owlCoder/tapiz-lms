import type { Result } from "../../../shared/result";
import type { JwtPayload } from "../../types";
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

export type AcademicCalendarActor = Pick<
  JwtPayload,
  "sub" | "role" | "universityId" | "facultyId"
> & { id?: number };
export type AcademicCalendarPeriodPatch = Partial<
  Omit<AcademicCalendarPeriodInput, "scope" | "actorId">
>;
export type AcademicCalendarBlackoutPatch = Partial<
  Omit<AcademicCalendarBlackoutInput, "scope" | "actorId">
>;
export type AcademicCalendarCategoryPatch = Omit<
  AcademicCalendarCategoryInput,
  "facultyId" | "actorId" | "key"
>;

export interface IAcademicCalendarService {
  list(
    actor: AcademicCalendarActor,
    scope: AcademicCalendarScope,
    range: { startsAt?: Date; endsAt?: Date; academicYear?: string },
  ): Promise<Result<AcademicCalendar>>;
  createPeriod(
    actor: AcademicCalendarActor,
    input: Omit<AcademicCalendarPeriodInput, "actorId">,
  ): Promise<Result<AcademicCalendarPeriod>>;
  updatePeriod(
    actor: AcademicCalendarActor,
    id: number,
    patch: AcademicCalendarPeriodPatch,
  ): Promise<Result<AcademicCalendarPeriod>>;
  deletePeriod(actor: AcademicCalendarActor, id: number): Promise<Result<void>>;
  createBlackout(
    actor: AcademicCalendarActor,
    input: Omit<AcademicCalendarBlackoutInput, "actorId">,
  ): Promise<Result<AcademicCalendarBlackout>>;
  updateBlackout(
    actor: AcademicCalendarActor,
    id: number,
    patch: AcademicCalendarBlackoutPatch,
  ): Promise<Result<AcademicCalendarBlackout>>;
  deleteBlackout(
    actor: AcademicCalendarActor,
    id: number,
  ): Promise<Result<void>>;
  listCategories(
    actor: AcademicCalendarActor,
    facultyId: number,
  ): Promise<Result<AcademicCalendarCategory[]>>;
  upsertCategory(
    actor: AcademicCalendarActor,
    input: Omit<AcademicCalendarCategoryInput, "actorId">,
  ): Promise<Result<AcademicCalendarCategory>>;
  deleteCategory(
    actor: AcademicCalendarActor,
    facultyId: number,
    key: string,
  ): Promise<Result<void>>;
  exportSnapshot(
    actor: AcademicCalendarActor,
    facultyId: number,
    academicYear: string,
  ): Promise<Result<AcademicCalendar>>;
  importCsv(
    actor: AcademicCalendarActor,
    facultyId: number,
    academicYear: string,
    csv: string,
  ): Promise<Result<AcademicCalendar>>;
  copyPreviousYear(
    actor: AcademicCalendarActor,
    facultyId: number,
    sourceAcademicYear: string,
    targetAcademicYear: string,
  ): Promise<Result<AcademicCalendar>>;
}

export function actorTenant(actor: AcademicCalendarActor): CalendarTenant {
  return { universityId: actor.universityId, facultyId: actor.facultyId };
}
