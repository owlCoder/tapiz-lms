import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { practicalActivities } from "../../db/schema";
import { PracticalActivity } from "../../../Domain/models/attendance/PracticalActivity";
import { ActivityAttachment } from "../../../Domain/models/attendance/ActivityAttachment";
import { ActivitySubmission } from "../../../Domain/models/attendance/ActivitySubmission";
import { SubmissionFile } from "../../../Domain/models/attendance/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type {
  PracticalActivitySummaryDto, PracticalActivityDetailDto, SubmissionDto,
  MySubmissionDto, CreatePracticalActivityDto, UpdatePracticalActivityDto, GradeSubmissionDto,
  UngradedSubmissionDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import { MessageCode } from "../../../shared/errorCode";
import { Ok, type Result, ErrCode, ErrCodeFrom } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToActivity } from "./practicalActivityRowMappers";
import type { IActivityAttachmentRepository } from "../../../Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
import type { IActivitySubmissionRepository } from "../../../Domain/repositories/knowledge/practical/IActivitySubmissionRepository";
import {
  buildCreatePracticalActivityInsert, buildPracticalActivityUpdateValues, hasPracticalActivityAccess, loadPracticalActivityDetail, loadPracticalActivitySummaries
} from "./practicalActivityRepositoryHelpers";
import { deleteAndReturn, insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

export class PracticalActivityRepository implements IPracticalActivityRepository {
  constructor(
    private readonly db: Db,
    private readonly logger: ILogger,
    private readonly attachmentRepo: IActivityAttachmentRepository,
    private readonly submissionRepo: IActivitySubmissionRepository,
  ) {}

  // ── Activity CRUD ────────────────────────────────────────────────────────────

  async findBySubject(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>> {
    try {
      return Ok(await loadPracticalActivitySummaries(this.db, subjectId, visibleOnly));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.findBySubject]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findById(id: number): Promise<Result<PracticalActivityDetailDto | null>> {
    try {
      return Ok(await loadPracticalActivityDetail(this.db, id));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.findById]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const row = await insertAndReturn(this.db, practicalActivities, buildCreatePracticalActivityInsert(assistantId, subjectId, dto));
      return Ok(rowToActivity(row));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.create]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async update(id: number, assistantId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const [row] = await updateAndReturn(this.db, practicalActivities, buildPracticalActivityUpdateValues(dto),
        and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId))!);
      if (!row) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
      return Ok(rowToActivity(row));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.update]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await deleteAndReturn(this.db, practicalActivities,
        and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId))!);
      return Ok(result.length > 0);
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.delete]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  // Access = the assistant is assigned to the activity's subject (owner or co-assistant), so
  // co-assistants can grade submissions and edit shared activities just like the owner.
  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      return Ok(await hasPracticalActivityAccess(this.db, id, assistantId));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.isOwner]", err);
      return ErrCode(MessageCode.ACCESS_CHECK_FAILED);
    }
  }

  // ── Attachment delegation ────────────────────────────────────────────────────

  addAttachment(activityId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<ActivityAttachment>> {
    return this.attachmentRepo.addAttachment(activityId, fileId, fileName, mimeType, size);
  }

  findAttachment(attachmentId: number): Promise<Result<ActivityAttachment | null>> {
    return this.attachmentRepo.findAttachment(attachmentId);
  }

  deleteAttachment(attachmentId: number): Promise<Result<void>> {
    return this.attachmentRepo.deleteAttachment(attachmentId);
  }

  findAttachmentsByActivity(activityId: number): Promise<Result<ActivityAttachment[]>> {
    return this.attachmentRepo.findAttachmentsByActivity(activityId);
  }

  // ── Submission delegation ────────────────────────────────────────────────────

  findOrCreateSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission>> {
    return this.submissionRepo.findOrCreateSubmission(activityId, studentId);
  }

  findSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission | null>> {
    return this.submissionRepo.findSubmission(activityId, studentId);
  }

  findSubmissionById(submissionId: number): Promise<Result<ActivitySubmission | null>> {
    return this.submissionRepo.findSubmissionById(submissionId);
  }

  addSubmissionFile(submissionId: number, fileId: string, fileName: string, mimeType: string, size: number, contentHash: string): Promise<Result<SubmissionFile>> {
    return this.submissionRepo.addSubmissionFile(submissionId, fileId, fileName, mimeType, size, contentHash);
  }

  deleteSubmissionFile(fileId: number, submissionId: number): Promise<Result<void>> {
    return this.submissionRepo.deleteSubmissionFile(fileId, submissionId);
  }

  findSubmissionFile(fileId: number): Promise<Result<SubmissionFile | null>> {
    return this.submissionRepo.findSubmissionFile(fileId);
  }

  findSubmissionFiles(submissionId: number): Promise<Result<SubmissionFile[]>> {
    return this.submissionRepo.findSubmissionFiles(submissionId);
  }

  gradeSubmission(submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>> {
    return this.submissionRepo.gradeSubmission(submissionId, dto);
  }

  findAllSubmissions(activityId: number): Promise<Result<SubmissionDto[]>> {
    return this.submissionRepo.findAllSubmissions(activityId);
  }

  findAllSubmissionFilesByActivity(activityId: number): Promise<Result<SubmissionFile[]>> {
    return this.submissionRepo.findAllSubmissionFilesByActivity(activityId);
  }

  findMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    return this.submissionRepo.findMySubmission(activityId, studentId);
  }

  findUngradedSubmissionsForAssistant(assistantId: number): Promise<Result<UngradedSubmissionDto[]>> {
    return this.submissionRepo.findUngradedSubmissionsForAssistant(assistantId);
  }

  findDuplicateGroups(activityId: number) {
    return this.submissionRepo.findDuplicateGroups(activityId);
  }
}
