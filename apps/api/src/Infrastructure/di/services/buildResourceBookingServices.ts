import { ResourceBookingService } from "../../../Application/services/resourceBooking/ResourceBookingService";
import type { AppRepositories } from "../repositories";
import type { AppServices } from "../services";

export function buildResourceBookingServices(
  r: AppRepositories,
): Pick<AppServices, "resourceBookingService"> {
  return {
    resourceBookingService: new ResourceBookingService(r.resourceBookingRepo),
  };
}
