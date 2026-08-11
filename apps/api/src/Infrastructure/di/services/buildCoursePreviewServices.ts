import { CoursePreviewService } from "../../../Application/services/coursePreview/CoursePreviewService";
import type { ICoursePreviewService } from "../../../Domain/services/coursePreview/ICoursePreviewService";
import type { AppRepositories } from "../repositories";

export interface CoursePreviewServices {
  coursePreviewService: ICoursePreviewService;
}

export function buildCoursePreviewServices(repositories: AppRepositories): CoursePreviewServices {
  return {
    coursePreviewService: new CoursePreviewService(
      repositories.coursePreviewRepo,
      repositories.subjectAssistantRepo,
    ),
  };
}
