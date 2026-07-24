import { TimetableService } from "../../../Application/services/timetable/TimetableService";
import { TimetableMailClient } from "../../../Application/services/timetable/TimetableMailClient";
import { TimetablePdfClient } from "../../../Application/services/timetable/TimetablePdfClient";
import { HighsTimetableOptimizer } from "../../../Application/services/timetable/solver/HighsTimetableOptimizer";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildTimetableServices(
  r: AppRepositories,
  logger: ILogger,
): Pick<AppServices, "timetableService" | "timetablePdfClient"> {
  const mailClient = new TimetableMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  const pdfClient = new TimetablePdfClient({
    baseUrl: process.env.PDF_SERVICE_URL ?? "",
    secret: process.env.PDF_SERVICE_SECRET ?? "",
  });
  // Stateless — safe to build once per warm instance, mirroring how mailClient/pdfClient are
  // built inline here rather than given their own DI lifecycle.
  const optimizer = new HighsTimetableOptimizer();
  return {
    timetableService: new TimetableService(r.timetableRepo, r.resourceBookingRepo, r.assistantRepo, r.subjectBaseRepo, r.studyProgramRepo, mailClient, optimizer, logger),
    timetablePdfClient: pdfClient,
  };
}
