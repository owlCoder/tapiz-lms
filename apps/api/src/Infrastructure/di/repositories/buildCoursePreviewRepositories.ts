import type { Db } from "../../db/index";
import { CoursePreviewRepository } from "../../repositories/coursePreview/CoursePreviewRepository";

export interface CoursePreviewRepositories {
  coursePreviewRepo: CoursePreviewRepository;
}

export function buildCoursePreviewRepositories(repoDb: (name: string) => Db): CoursePreviewRepositories {
  return { coursePreviewRepo: new CoursePreviewRepository(repoDb("CoursePreviewRepository")) };
}
