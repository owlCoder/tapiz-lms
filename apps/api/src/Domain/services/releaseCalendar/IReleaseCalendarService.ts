import type { Result } from "../../../shared/result";
import type { ReleaseCalendarEntry, ReleaseContentOption, ReleaseContentType } from "../../models/ReleaseCalendar";
import type { CalendarTenant } from "../../repositories/academicCalendar/IAcademicCalendarRepository";
import type { IReleaseCalendarRepository } from "../../repositories/releaseCalendar/IReleaseCalendarRepository";

export interface ReleaseCalendarActor extends CalendarTenant {
  id: number;
  role: string;
}

export interface ReleaseCalendarQuery {
  startsAt: Date;
  endsAt: Date;
  subjectId?: number;
}

export interface ScheduleReleaseInput {
  contentType: ReleaseContentType;
  contentId: number;
  subjectId: number;
  title: string;
  releaseAt: Date;
}

export interface IReleaseCalendarService {
  list(actor: ReleaseCalendarActor, query: ReleaseCalendarQuery): Promise<Result<ReleaseCalendarEntry[]>>;
  listContent(actor: ReleaseCalendarActor, subjectId: number): Promise<Result<ReleaseContentOption[]>>;
  schedule(actor: ReleaseCalendarActor, input: ScheduleReleaseInput): Promise<Result<ReleaseCalendarEntry>>;
  unschedule(actor: ReleaseCalendarActor, id: number): Promise<Result<boolean>>;
}

export type ReleaseCalendarRepository = IReleaseCalendarRepository;
