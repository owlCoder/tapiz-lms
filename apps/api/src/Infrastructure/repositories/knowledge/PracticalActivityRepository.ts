import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { practicalActivities } from "../../db/schema";
import { PracticalActivity } from "../../../Domain/models/PracticalActivity";
import { ActivityAttachment } from "../../../Domain/models/ActivityAttachment";
import { ActivitySubmission } from "../../../Domain/models/ActivitySubmission";
import { SubmissionFile } from "../../../Domain/models/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type {
  PracticalActivitySummaryDto, PracticalActivityDetailDto, SubmissionDto,
  MySubmissionDto, CreatePracticalActivityDto, UpdatePracticalActivityDto, GradeSubmissionDto,
  UngradedSubmissionDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Ok, Err, type Result, ErrCode } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToActivity } from "./practicalActivityRowMappers";
import type { IActivityAttachmentRepository } from "../../../Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
import type { IActivitySubmissionRepository } from "../../../Domain/repositories/knowledge/practical/IActivitySubmissionRepository";
import {
  buildCreatePracticalActivityInsert,
  buildPracticalActivityUpdateValues,
  hasPracticalActivityAccess,
  loadPracticalActivityDetail,
  loadPracticalActivitySummaries,
} from "./practicalActivityRepositoryHelpers";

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
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<PracticalActivityDetailDto | null>> {
    try {
      return Ok(await loadPracticalActivityDetail(this.db, id));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.findById]", err);
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const [row] = await this.db
        .insert(practicalActivities)
        .values(buildCreatePracticalActivityInsert(assistantId, subjectId, dto))
        .returning();
      return Ok(rowToActivity(row));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.create]", err);
      return Err("Greška pri kreiranju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const [row] = await this.db.update(practicalActivities).set(buildPracticalActivityUpdateValues(dto))
        .where(and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId))).returning();
      if (!row) return ErrCode(MessageCode.ACTIVITY_NOT_FOUND_OR_FORBIDDEN);
      return Ok(rowToActivity(row));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.update]", err);
      return Err("Greška pri ažuriranju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db.delete(practicalActivities)
        .where(and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.delete]", err);
      return Err("Greška pri brisanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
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
