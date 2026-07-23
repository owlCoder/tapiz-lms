import { ResourceBookingService } from "../../../Application/services/resourceBooking/ResourceBookingService";
import { ResourceBookingMailClient } from "../../../Application/services/resourceBooking/ResourceBookingMailClient";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildResourceBookingServices(
  r: AppRepositories,
  logger: ILogger,
): Pick<AppServices, "resourceBookingService"> {
  const mailClient = new ResourceBookingMailClient({
    baseUrl: process.env.MAIL_SERVICE_URL ?? "",
    secret: process.env.MAIL_SERVICE_SECRET ?? "",
  });
  return {
    resourceBookingService: new ResourceBookingService(r.resourceBookingRepo, r.assistantRepo, mailClient, logger),
  };
}
