import type {
  CoursePreviewRequestDto,
  CoursePreviewResultDto,
  CoursePreviewViewerOptionsDto,
} from "../../dto/coursePreview/CoursePreviewDto";
import type { Result } from "../../../shared/result";

export interface ICoursePreviewService {
  listViewers(assistantId: number, subjectId: number): Promise<Result<CoursePreviewViewerOptionsDto>>;
  preview(assistantId: number, subjectId: number, request: CoursePreviewRequestDto): Promise<Result<CoursePreviewResultDto>>;
}
