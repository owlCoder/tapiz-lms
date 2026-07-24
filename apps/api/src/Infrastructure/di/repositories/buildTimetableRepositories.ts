import type { Db } from "../../db/index";
import { TimetableRepository } from "../../repositories/timetable/TimetableRepository";
import type { AppRepositories } from "../repositories";

export function buildTimetableRepositories(
  repoDb: (name: string) => Db,
): Pick<AppRepositories, "timetableRepo"> {
  return {
    timetableRepo: new TimetableRepository(repoDb("TimetableRepository")),
  };
}
