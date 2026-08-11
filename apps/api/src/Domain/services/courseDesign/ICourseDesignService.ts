import type { CourseDesignWorkspaceDto, SaveCourseDesignDraftDto } from "../../dto/courseDesign/CourseDesignDto";
import type { Result } from "../../../shared/result";

export interface ICourseDesignService {
  getWorkspace(assistantId: number, subjectId: number): Promise<Result<CourseDesignWorkspaceDto>>;
  saveDraft(assistantId: number, subjectId: number, input: SaveCourseDesignDraftDto): Promise<Result<CourseDesignWorkspaceDto>>;
  discardDraft(assistantId: number, subjectId: number): Promise<Result<CourseDesignWorkspaceDto>>;
  publish(assistantId: number, subjectId: number): Promise<Result<CourseDesignWorkspaceDto>>;
}
