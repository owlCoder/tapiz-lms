import type { Db } from "../../db/index";
import { CourseDesignRepository } from "../../repositories/courseDesign/CourseDesignRepository";

export interface CourseDesignRepositories { courseDesignRepo: CourseDesignRepository }

export function buildCourseDesignRepositories(repoDb: (name: string) => Db): CourseDesignRepositories {
  return { courseDesignRepo: new CourseDesignRepository(repoDb("CourseDesignRepository")) };
}
