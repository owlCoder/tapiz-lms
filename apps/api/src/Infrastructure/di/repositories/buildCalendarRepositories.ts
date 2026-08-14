import { AcademicCalendarRepository } from "../../repositories/academicCalendar/AcademicCalendarRepository";
import { ReleaseCalendarRepository } from "../../repositories/releaseCalendar/ReleaseCalendarRepository";

export interface CalendarRepositories {
  academicCalendarRepo: AcademicCalendarRepository;
  releaseCalendarRepo: ReleaseCalendarRepository;
}

export function buildCalendarRepositories(): CalendarRepositories {
  return {
    academicCalendarRepo: new AcademicCalendarRepository(),
    releaseCalendarRepo: new ReleaseCalendarRepository(),
  };
}
