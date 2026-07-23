import type { Db } from "../../db/index";
import { ResourceBookingRepository } from "../../repositories/resourceBooking/ResourceBookingRepository";
import type { AppRepositories } from "../repositories";

export function buildResourceBookingRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "resourceBookingRepo"> {
  return {
    resourceBookingRepo: new ResourceBookingRepository(repoDb("ResourceBookingRepository")),
  };
}
