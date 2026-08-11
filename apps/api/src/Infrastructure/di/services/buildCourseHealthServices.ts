import { CourseHealthService } from "../../../Application/services/courseHealth/CourseHealthService";
import type { AppRepositories } from "../repositories";

export function buildCourseHealthServices(repositories: AppRepositories) {
  return {
    courseHealthService: new CourseHealthService(repositories.courseHealthRepo, repositories.subjectAssistantRepo),
  };
}
