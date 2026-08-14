import type { Result } from "../../../shared/result";
import type { ReleaseCalendarEntry, ReleaseContentOption, ReleaseContentType } from "../../models/ReleaseCalendar";
import type { CalendarTenant } from "../academicCalendar/IAcademicCalendarRepository";

export interface ReleaseCalendarInput {
  contentType: ReleaseContentType;
  contentId: number;
  subjectId: number;
  title: string;
  releaseAt: Date;
  actorId: number;
}

export interface ReleaseCalendarActor {
  id: number;
  role: string;
  universityId: number | null;
  facultyId: number | null;
}

export interface IReleaseCalendarRepository {
  list(tenant: CalendarTenant, actor: ReleaseCalendarActor, range: { startsAt: Date; endsAt: Date; subjectId?: number }): Promise<Result<ReleaseCalendarEntry[]>>;
  listContent(tenant: CalendarTenant, actor: ReleaseCalendarActor, subjectId: number): Promise<Result<ReleaseContentOption[]>>;
  findById(tenant: CalendarTenant, id: number): Promise<Result<ReleaseCalendarEntry | null>>;
  canManageContent(tenant: CalendarTenant, actor: ReleaseCalendarActor, input: Pick<ReleaseCalendarInput, "contentType" | "contentId" | "subjectId">): Promise<Result<boolean>>;
  upsert(tenant: CalendarTenant, input: ReleaseCalendarInput): Promise<Result<ReleaseCalendarEntry>>;
  delete(tenant: CalendarTenant, id: number): Promise<Result<boolean>>;
}
