import type { ILogger } from "../../../Domain/ports/ILogger";
import { CourseHealthRepository } from "../../repositories/courseHealth/CourseHealthRepository";

export function buildCourseHealthRepositories(logger: ILogger) {
  return { courseHealthRepo: new CourseHealthRepository(logger) };
}
