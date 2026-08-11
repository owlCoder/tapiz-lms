import { CourseDesignService } from "../../../Application/services/courseDesign/CourseDesignService";
import type { ICourseDesignService } from "../../../Domain/services/courseDesign/ICourseDesignService";
import type { AppRepositories } from "../repositories";

export interface CourseDesignServices { courseDesignService: ICourseDesignService }

export function buildCourseDesignServices(repositories: AppRepositories): CourseDesignServices {
  return { courseDesignService: new CourseDesignService(repositories.courseDesignRepo, repositories.coursePreviewRepo, repositories.subjectAssistantRepo) };
}
