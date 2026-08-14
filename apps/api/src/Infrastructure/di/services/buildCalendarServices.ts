import { AcademicCalendarService } from "../../../Application/services/academicCalendar/AcademicCalendarService";
import { AcademicCalendarPdfClient } from "../../../Application/services/academicCalendar/AcademicCalendarPdfClient";
import { ReleaseCalendarService } from "../../../Application/services/releaseCalendar/ReleaseCalendarService";
import type { IAcademicCalendarService } from "../../../Domain/services/academicCalendar/IAcademicCalendarService";
import type { IReleaseCalendarService } from "../../../Domain/services/releaseCalendar/IReleaseCalendarService";
import type { AppRepositories } from "../repositories";

export interface CalendarServices {
  academicCalendarService: IAcademicCalendarService;
  academicCalendarPdfClient: AcademicCalendarPdfClient;
  releaseCalendarService: IReleaseCalendarService;
}

export function buildCalendarServices(repositories: AppRepositories): CalendarServices {
  return {
    academicCalendarService: new AcademicCalendarService(repositories.academicCalendarRepo),
    academicCalendarPdfClient: new AcademicCalendarPdfClient({ baseUrl: process.env.PDF_SERVICE_URL ?? "", secret: process.env.PDF_SERVICE_SECRET ?? "" }),
    releaseCalendarService: new ReleaseCalendarService(repositories.releaseCalendarRepo),
  };
}
