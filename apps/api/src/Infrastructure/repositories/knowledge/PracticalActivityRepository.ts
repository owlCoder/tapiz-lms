import { eq, and, asc, desc, count, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { practicalActivities, activityAttachments, activitySubmissions } from "../../db/schema";
import { PracticalActivity } from "../../../Domain/models/PracticalActivity";
import { ActivityAttachment } from "../../../Domain/models/ActivityAttachment";
import { ActivitySubmission } from "../../../Domain/models/ActivitySubmission";
import { SubmissionFile } from "../../../Domain/models/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type {
  PracticalActivitySummaryDto, PracticalActivityDetailDto, SubmissionDto,
  MySubmissionDto, CreatePracticalActivityDto, UpdatePracticalActivityDto, GradeSubmissionDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToActivity } from "./practicalActivityRowMappers";
import type { IActivityAttachmentRepository } from "../../../Domain/repositories/knowledge/practical/IActivityAttachmentRepository";
import type { IActivitySubmissionRepository } from "../../../Domain/repositories/knowledge/practical/IActivitySubmissionRepository";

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
      const rows = await this.db
        .select({
          id: practicalActivities.id, title: practicalActivities.title,
          activityType: practicalActivities.activityType, visibleFrom: practicalActivities.visibleFrom,
          uploadsOpenAt: practicalActivities.uploadsOpenAt, uploadsCloseAt: practicalActivities.uploadsCloseAt,
          maxFileSizeMb: practicalActivities.maxFileSizeMb, createdAt: practicalActivities.createdAt,
          attachmentCount: count(activityAttachments.id),
        })
        .from(practicalActivities)
        .leftJoin(activityAttachments, eq(activityAttachments.activity_id, practicalActivities.id))
        .where(eq(practicalActivities.subject_id, subjectId))
        .groupBy(practicalActivities.id)
        .orderBy(desc(practicalActivities.createdAt));

      const activityIds = rows.map(r => r.id);
      const submCounts = activityIds.length > 0
        ? await this.db.select({ activity_id: activitySubmissions.activity_id, cnt: count() })
            .from(activitySubmissions).where(inArray(activitySubmissions.activity_id, activityIds))
            .groupBy(activitySubmissions.activity_id)
        : [];

      const submMap = new Map(submCounts.map(s => [s.activity_id, s.cnt]));
      const now = new Date();
      return Ok(rows
        .filter(r => !visibleOnly || !r.visibleFrom || r.visibleFrom <= now)
        .map(r => ({ ...r, submissionCount: submMap.get(r.id) ?? 0 })),
      );
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.findBySubject]", err);
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<PracticalActivityDetailDto | null>> {
    try {
      const rows = await this.db.select().from(practicalActivities).where(eq(practicalActivities.id, id)).limit(1);
      if (!rows[0]) return Ok(null);
      const a = rows[0];
      const attachRows = await this.db.select().from(activityAttachments)
        .where(eq(activityAttachments.activity_id, id)).orderBy(asc(activityAttachments.uploadedAt));
      const [{ submissionCount }] = await this.db.select({ submissionCount: count() })
        .from(activitySubmissions).where(eq(activitySubmissions.activity_id, id));
      return Ok({
        id: a.id, title: a.title, activityType: a.activityType, description: a.description,
        visibleFrom: a.visibleFrom, uploadsOpenAt: a.uploadsOpenAt, uploadsCloseAt: a.uploadsCloseAt,
        allowedMimeTypes: (a.allowedMimeTypes as string[]) ?? [], maxFileSizeMb: a.maxFileSizeMb,
        scoreColumnId: a.scoreColumnId, attachmentCount: attachRows.length, submissionCount, createdAt: a.createdAt,
        attachments: attachRows.map(att => ({ id: att.id, fileName: att.fileName, mimeType: att.mimeType, size: att.size, uploadedAt: att.uploadedAt })),
      });
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.findById]", err);
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const [row] = await this.db.insert(practicalActivities).values({
        subject_id: subjectId, assistant_id: assistantId, title: dto.title,
        activityType: dto.activityType ?? "kolokvijum", description: dto.description ?? "",
        visibleFrom: dto.visibleFrom ? new Date(dto.visibleFrom) : null,
        uploadsOpenAt: dto.uploadsOpenAt ? new Date(dto.uploadsOpenAt) : null,
        uploadsCloseAt: dto.uploadsCloseAt ? new Date(dto.uploadsCloseAt) : null,
        allowedMimeTypes: (dto.allowedMimeTypes ?? []) as unknown as typeof practicalActivities.$inferInsert["allowedMimeTypes"],
        maxFileSizeMb: dto.maxFileSizeMb ?? 10, scoreColumnId: dto.scoreColumnId ?? null,
      }).returning();
      return Ok(rowToActivity(row));
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.create]", err);
      return Err("Greška pri kreiranju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, assistantId: number, dto: UpdatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const values: Partial<typeof practicalActivities.$inferInsert> = { updatedAt: new Date() };
      if (dto.title            !== undefined) values.title            = dto.title;
      if (dto.activityType     !== undefined) values.activityType     = dto.activityType;
      if (dto.description      !== undefined) values.description      = dto.description;
      if (dto.visibleFrom      !== undefined) values.visibleFrom      = dto.visibleFrom ? new Date(dto.visibleFrom) : null;
      if (dto.uploadsOpenAt    !== undefined) values.uploadsOpenAt    = dto.uploadsOpenAt ? new Date(dto.uploadsOpenAt) : null;
      if (dto.uploadsCloseAt   !== undefined) values.uploadsCloseAt   = dto.uploadsCloseAt ? new Date(dto.uploadsCloseAt) : null;
      if (dto.allowedMimeTypes !== undefined) values.allowedMimeTypes = dto.allowedMimeTypes as unknown as typeof practicalActivities.$inferInsert["allowedMimeTypes"];
      if (dto.maxFileSizeMb    !== undefined) values.maxFileSizeMb    = dto.maxFileSizeMb;
      if (dto.scoreColumnId    !== undefined) values.scoreColumnId    = dto.scoreColumnId;
      const [row] = await this.db.update(practicalActivities).set(values)
        .where(and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId))).returning();
      if (!row) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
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
      const rows = await this.db.execute(sql`
        SELECT 1 FROM practical_activities pa
        WHERE pa.id = ${id}
          AND (
            EXISTS (SELECT 1 FROM subjects s WHERE s.id = pa.subject_id AND s.assistant_id = ${assistantId})
            OR EXISTS (SELECT 1 FROM subject_assistants sa WHERE sa.subject_id = pa.subject_id AND sa.assistant_id = ${assistantId})
          )
        LIMIT 1
      `);
      return Ok(rows.rows.length > 0);
    } catch (err) {
      this.logger.error("[PracticalActivityRepository.isOwner]", err);
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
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

  addSubmissionFile(submissionId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<SubmissionFile>> {
    return this.submissionRepo.addSubmissionFile(submissionId, fileId, fileName, mimeType, size);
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

  findMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    return this.submissionRepo.findMySubmission(activityId, studentId);
  }
}
