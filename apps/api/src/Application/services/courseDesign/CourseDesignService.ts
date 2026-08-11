import type { SaveCourseDesignDraftDto, CourseDesignWorkspaceDto } from "../../../Domain/dto/courseDesign/CourseDesignDto";
import type { ICourseDesignRepository } from "../../../Domain/repositories/courseDesign/ICourseDesignRepository";
import type { ICoursePreviewRepository } from "../../../Domain/repositories/coursePreview/ICoursePreviewRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ICourseDesignService } from "../../../Domain/services/courseDesign/ICourseDesignService";
import { ErrCode, ErrCodeFrom, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { buildCourseDesignWorkspace, normalizePlan } from "./courseDesignCalculator";

export class CourseDesignService implements ICourseDesignService {
  constructor(
    private readonly repo: ICourseDesignRepository,
    private readonly contentRepo: ICoursePreviewRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async getWorkspace(assistantId: number, subjectId: number): Promise<Result<CourseDesignWorkspaceDto>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return access;
    return this.load(subjectId);
  }

  async saveDraft(assistantId: number, subjectId: number, input: SaveCourseDesignDraftDto): Promise<Result<CourseDesignWorkspaceDto>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return access;
    try {
      const content = await this.contentRepo.loadContent(subjectId);
      if (!content.subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
      const nodeKeys = new Set(buildCourseDesignWorkspace(content, await this.repo.get(subjectId))?.nodes.map((node) => node.key) ?? []);
      const normalized = normalizePlan(input.plan, nodeKeys);
      if (!normalized || !validDates(normalized.scheduleChanges)) return ErrCode(MessageCode.INVALID_REQUEST);
      const saved = await this.repo.saveDraft(subjectId, assistantId, input.baseVersion, normalized);
      if (!saved) return ErrCode(MessageCode.COURSE_DESIGN_VERSION_CONFLICT);
      return Ok(buildCourseDesignWorkspace(content, saved)!);
    } catch (error) {
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  async discardDraft(assistantId: number, subjectId: number): Promise<Result<CourseDesignWorkspaceDto>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return access;
    try {
      await this.repo.discardDraft(subjectId);
      return this.load(subjectId);
    } catch (error) {
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  async publish(assistantId: number, subjectId: number): Promise<Result<CourseDesignWorkspaceDto>> {
    const access = await this.authorize(assistantId, subjectId);
    if (!access.ok) return access;
    try {
      const content = await this.contentRepo.loadContent(subjectId);
      if (!content.subject) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
      const state = await this.repo.get(subjectId);
      if (!state.draftPlan) return ErrCode(MessageCode.COURSE_DESIGN_DRAFT_NOT_FOUND);
      const workspace = buildCourseDesignWorkspace(content, state)!;
      if (workspace.diagnostics.some((item) => item.severity === "critical")) return ErrCode(MessageCode.COURSE_DESIGN_PUBLISH_BLOCKED);
      const published = await this.repo.publish(subjectId, assistantId);
      if (!published) return ErrCode(MessageCode.COURSE_DESIGN_VERSION_CONFLICT);
      const refreshed = await this.contentRepo.loadContent(subjectId);
      return Ok(buildCourseDesignWorkspace(refreshed, published)!);
    } catch (error) {
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  private async load(subjectId: number): Promise<Result<CourseDesignWorkspaceDto>> {
    try {
      const [content, state] = await Promise.all([this.contentRepo.loadContent(subjectId), this.repo.get(subjectId)]);
      const workspace = buildCourseDesignWorkspace(content, state);
      return workspace ? Ok(workspace) : ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    } catch (error) {
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, error);
    }
  }

  private async authorize(assistantId: number, subjectId: number): Promise<Result<void>> {
    const access = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!access.ok) return access;
    return access.value ? Ok(undefined) : ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
  }
}

function validDates(changes: SaveCourseDesignDraftDto["plan"]["scheduleChanges"]): boolean {
  return changes.every((change) => [change.availableFrom, change.availableUntil].every((value) => value == null || !Number.isNaN(Date.parse(value))));
}
