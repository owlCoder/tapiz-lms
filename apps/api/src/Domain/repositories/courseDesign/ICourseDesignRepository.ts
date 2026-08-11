import type { CourseDesignPlan } from "../../dto/courseDesign/CourseDesignDto";

export interface CourseDesignStoredState {
  publishedPlan: CourseDesignPlan;
  draftPlan: CourseDesignPlan | null;
  draftBaseVersion: number | null;
  version: number;
  draftUpdatedAt: Date | null;
}

export interface ICourseDesignRepository {
  get(subjectId: number): Promise<CourseDesignStoredState>;
  saveDraft(subjectId: number, assistantId: number, baseVersion: number, plan: CourseDesignPlan): Promise<CourseDesignStoredState | null>;
  discardDraft(subjectId: number): Promise<void>;
  publish(subjectId: number, assistantId: number): Promise<CourseDesignStoredState | null>;
}
