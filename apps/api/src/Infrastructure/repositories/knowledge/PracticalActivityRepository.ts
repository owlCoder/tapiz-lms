import { eq, and, asc, desc, count, inArray } from "drizzle-orm";
import type { Db } from "../../db/index";
import {
  practicalActivities, activityAttachments, activitySubmissions, submissionFiles, students,
} from "../../db/schema";
import { PracticalActivity } from "../../../Domain/models/PracticalActivity";
import { ActivityAttachment } from "../../../Domain/models/ActivityAttachment";
import { ActivitySubmission } from "../../../Domain/models/ActivitySubmission";
import { SubmissionFile } from "../../../Domain/models/SubmissionFile";
import type { IPracticalActivityRepository } from "../../../Domain/repositories/knowledge/practical/IPracticalActivityRepository";
import type {
  PracticalActivitySummaryDto,
  PracticalActivityDetailDto,
  SubmissionDto,
  MySubmissionDto,
  CreatePracticalActivityDto,
  UpdatePracticalActivityDto,
  GradeSubmissionDto,
} from "../../../Domain/dto/knowledge/PracticalActivityDto";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";

function rowToActivity(row: typeof practicalActivities.$inferSelect): PracticalActivity {
  const a = Object.assign(new PracticalActivity(), row);
  a.allowedMimeTypes = (row.allowedMimeTypes as string[]) ?? [];
  return a;
}

function rowToAttachment(row: typeof activityAttachments.$inferSelect): ActivityAttachment {
  return Object.assign(new ActivityAttachment(), row);
}

function rowToSubmission(row: typeof activitySubmissions.$inferSelect): ActivitySubmission {
  return Object.assign(new ActivitySubmission(), row);
}

function rowToFile(row: typeof submissionFiles.$inferSelect): SubmissionFile {
  return Object.assign(new SubmissionFile(), row);
}

export class PracticalActivityRepository implements IPracticalActivityRepository {
  constructor(private readonly db: Db) {}

  async findBySubject(subjectId: number, visibleOnly: boolean): Promise<Result<PracticalActivitySummaryDto[]>> {
    try {
      const rows = await this.db
        .select({
          id:              practicalActivities.id,
          title:           practicalActivities.title,
          activityType:    practicalActivities.activityType,
          visibleFrom:     practicalActivities.visibleFrom,
          uploadsOpenAt:   practicalActivities.uploadsOpenAt,
          uploadsCloseAt:  practicalActivities.uploadsCloseAt,
          maxFileSizeMb:   practicalActivities.maxFileSizeMb,
          createdAt:       practicalActivities.createdAt,
          attachmentCount: count(activityAttachments.id),
        })
        .from(practicalActivities)
        .leftJoin(activityAttachments, eq(activityAttachments.activity_id, practicalActivities.id))
        .where(eq(practicalActivities.subject_id, subjectId))
        .groupBy(practicalActivities.id)
        .orderBy(desc(practicalActivities.createdAt));

      const activityIds = rows.map(r => r.id);
      const submCounts = activityIds.length > 0
        ? await this.db
            .select({ activity_id: activitySubmissions.activity_id, cnt: count() })
            .from(activitySubmissions)
            .where(inArray(activitySubmissions.activity_id, activityIds))
            .groupBy(activitySubmissions.activity_id)
        : [];

      const submMap = new Map(submCounts.map(s => [s.activity_id, s.cnt]));

      const now = new Date();
      return Ok(rows
        .filter(r => !visibleOnly || !r.visibleFrom || r.visibleFrom <= now)
        .map(r => ({
          ...r,
          submissionCount: submMap.get(r.id) ?? 0,
        }))
      );
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findBySubject]", err);
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<PracticalActivityDetailDto | null>> {
    try {
      const rows = await this.db
        .select()
        .from(practicalActivities)
        .where(eq(practicalActivities.id, id))
        .limit(1);

      if (!rows[0]) return Ok(null);
      const a = rows[0];

      const attachRows = await this.db
        .select()
        .from(activityAttachments)
        .where(eq(activityAttachments.activity_id, id))
        .orderBy(asc(activityAttachments.uploadedAt));

      const [{ submissionCount }] = await this.db
        .select({ submissionCount: count() })
        .from(activitySubmissions)
        .where(eq(activitySubmissions.activity_id, id));

      return Ok({
        id:              a.id,
        title:           a.title,
        activityType:    a.activityType,
        description:     a.description,
        visibleFrom:     a.visibleFrom,
        uploadsOpenAt:   a.uploadsOpenAt,
        uploadsCloseAt:  a.uploadsCloseAt,
        allowedMimeTypes: (a.allowedMimeTypes as string[]) ?? [],
        maxFileSizeMb:   a.maxFileSizeMb,
        scoreColumnId:   a.scoreColumnId,
        attachmentCount: attachRows.length,
        submissionCount,
        createdAt:       a.createdAt,
        attachments:     attachRows.map(att => ({
          id:         att.id,
          fileName:   att.fileName,
          mimeType:   att.mimeType,
          size:       att.size,
          uploadedAt: att.uploadedAt,
        })),
      });
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findById]", err);
      return Err("Greška pri učitavanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(assistantId: number, subjectId: number, dto: CreatePracticalActivityDto): Promise<Result<PracticalActivity>> {
    try {
      const [row] = await this.db
        .insert(practicalActivities)
        .values({
          subject_id:       subjectId,
          assistant_id:     assistantId,
          title:            dto.title,
          activityType:     dto.activityType ?? "kolokvijum",
          description:      dto.description ?? "",
          visibleFrom:      dto.visibleFrom ? new Date(dto.visibleFrom) : null,
          uploadsOpenAt:    dto.uploadsOpenAt ? new Date(dto.uploadsOpenAt) : null,
          uploadsCloseAt:   dto.uploadsCloseAt ? new Date(dto.uploadsCloseAt) : null,
          allowedMimeTypes: (dto.allowedMimeTypes ?? []) as unknown as typeof practicalActivities.$inferInsert["allowedMimeTypes"],
          maxFileSizeMb:    dto.maxFileSizeMb ?? 10,
          scoreColumnId:    dto.scoreColumnId ?? null,
        })
        .returning();
      return Ok(rowToActivity(row));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.create]", err);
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

      const [row] = await this.db
        .update(practicalActivities)
        .set(values)
        .where(and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId)))
        .returning();

      if (!row) return Err("Aktivnost nije pronađena ili nemate dozvolu", StatusByCode[ErrorCode.FORBIDDEN]);
      return Ok(rowToActivity(row));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.update]", err);
      return Err("Greška pri ažuriranju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db
        .delete(practicalActivities)
        .where(and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId)));
      return Ok((result.rowCount ?? 0) > 0);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.delete]", err);
      return Err("Greška pri brisanju aktivnosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isOwner(id: number, assistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ id: practicalActivities.id })
        .from(practicalActivities)
        .where(and(eq(practicalActivities.id, id), eq(practicalActivities.assistant_id, assistantId)))
        .limit(1);
      return Ok(rows.length > 0);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.isOwner]", err);
      return Err("Greška pri proveri pristupa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addAttachment(activityId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<ActivityAttachment>> {
    try {
      const [row] = await this.db
        .insert(activityAttachments)
        .values({ activity_id: activityId, fileId, fileName, mimeType, size })
        .returning();
      return Ok(rowToAttachment(row));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.addAttachment]", err);
      return Err("Greška pri dodavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttachment(attachmentId: number): Promise<Result<ActivityAttachment | null>> {
    try {
      const rows = await this.db
        .select()
        .from(activityAttachments)
        .where(eq(activityAttachments.id, attachmentId))
        .limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(rowToAttachment(rows[0]));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findAttachment]", err);
      return Err("Greška pri učitavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteAttachment(attachmentId: number): Promise<Result<void>> {
    try {
      await this.db.delete(activityAttachments).where(eq(activityAttachments.id, attachmentId));
      return Ok(undefined);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.deleteAttachment]", err);
      return Err("Greška pri brisanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAttachmentsByActivity(activityId: number): Promise<Result<ActivityAttachment[]>> {
    try {
      const rows = await this.db
        .select()
        .from(activityAttachments)
        .where(eq(activityAttachments.activity_id, activityId));
      return Ok(rows.map(rowToAttachment));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findAttachmentsByActivity]", err);
      return Err("Greška pri učitavanju fajlova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findOrCreateSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission>> {
    try {
      const existing = await this.db
        .select()
        .from(activitySubmissions)
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId)))
        .limit(1);

      if (existing[0]) return Ok(rowToSubmission(existing[0]));

      const [row] = await this.db
        .insert(activitySubmissions)
        .values({ activity_id: activityId, student_id: studentId })
        .returning();
      return Ok(rowToSubmission(row));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findOrCreateSubmission]", err);
      return Err("Greška pri kreiranju predaje", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission | null>> {
    try {
      const rows = await this.db
        .select()
        .from(activitySubmissions)
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId)))
        .limit(1);
      return Ok(rows[0] ? rowToSubmission(rows[0]) : null);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findSubmission]", err);
      return Err("Greška pri učitavanju predaje", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmissionById(submissionId: number): Promise<Result<ActivitySubmission | null>> {
    try {
      const rows = await this.db
        .select()
        .from(activitySubmissions)
        .where(eq(activitySubmissions.id, submissionId))
        .limit(1);
      return Ok(rows[0] ? rowToSubmission(rows[0]) : null);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findSubmissionById]", err);
      return Err("Greška pri učitavanju predaje", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addSubmissionFile(submissionId: number, fileId: string, fileName: string, mimeType: string, size: number): Promise<Result<SubmissionFile>> {
    try {
      const [row] = await this.db
        .insert(submissionFiles)
        .values({ submission_id: submissionId, fileId, fileName, mimeType, size })
        .returning();
      return Ok(rowToFile(row));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.addSubmissionFile]", err);
      return Err("Greška pri dodavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteSubmissionFile(fileId: number, submissionId: number): Promise<Result<void>> {
    try {
      await this.db
        .delete(submissionFiles)
        .where(and(eq(submissionFiles.id, fileId), eq(submissionFiles.submission_id, submissionId)));
      return Ok(undefined);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.deleteSubmissionFile]", err);
      return Err("Greška pri brisanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmissionFile(fileId: number): Promise<Result<SubmissionFile | null>> {
    try {
      const rows = await this.db
        .select()
        .from(submissionFiles)
        .where(eq(submissionFiles.id, fileId))
        .limit(1);
      return Ok(rows[0] ? rowToFile(rows[0]) : null);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findSubmissionFile]", err);
      return Err("Greška pri učitavanju fajla", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findSubmissionFiles(submissionId: number): Promise<Result<SubmissionFile[]>> {
    try {
      const rows = await this.db
        .select()
        .from(submissionFiles)
        .where(eq(submissionFiles.submission_id, submissionId))
        .orderBy(asc(submissionFiles.uploadedAt));
      return Ok(rows.map(rowToFile));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findSubmissionFiles]", err);
      return Err("Greška pri učitavanju fajlova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async gradeSubmission(submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>> {
    try {
      const values: Partial<typeof activitySubmissions.$inferInsert> = { updatedAt: new Date() };
      if (dto.score   !== undefined) values.score   = dto.score;
      if (dto.comment !== undefined) values.comment = dto.comment;

      await this.db
        .update(activitySubmissions)
        .set(values)
        .where(eq(activitySubmissions.id, submissionId));
      return Ok(undefined);
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.gradeSubmission]", err);
      return Err("Greška pri ocenjivanju predaje", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllSubmissions(activityId: number): Promise<Result<SubmissionDto[]>> {
    try {
      const submRows = await this.db
        .select({
          id:             activitySubmissions.id,
          student_id:     activitySubmissions.student_id,
          score:          activitySubmissions.score,
          comment:        activitySubmissions.comment,
          submittedAt:    activitySubmissions.submittedAt,
          firstName:      students.firstName,
          lastName:       students.lastName,
          indexNumber:    students.indexNumber,
          smer:           students.smer,
          enrollmentYear: students.enrollmentYear,
        })
        .from(activitySubmissions)
        .innerJoin(students, eq(students.id, activitySubmissions.student_id))
        .where(eq(activitySubmissions.activity_id, activityId))
        .orderBy(asc(students.lastName));

      const submIds = submRows.map(s => s.id);
      const allFiles = submIds.length > 0
        ? await this.db.select().from(submissionFiles)
            .where(inArray(submissionFiles.submission_id, submIds))
            .orderBy(asc(submissionFiles.uploadedAt))
        : [];

      const filesBySubmission = new Map<number, typeof allFiles>();
      for (const f of allFiles) {
        const list = filesBySubmission.get(f.submission_id) ?? [];
        list.push(f);
        filesBySubmission.set(f.submission_id, list);
      }

      return Ok(submRows.map(s => ({
        id:             s.id,
        studentId:      s.student_id,
        studentName:    `${s.firstName} ${s.lastName}`,
        indexNumber:    String(s.indexNumber),
        smer:           s.smer,
        enrollmentYear: s.enrollmentYear,
        score:          s.score,
        comment:        s.comment,
        submittedAt:    s.submittedAt,
        files:       (filesBySubmission.get(s.id) ?? []).map(f => ({
          id:         f.id,
          fileName:   f.fileName,
          mimeType:   f.mimeType,
          size:       f.size,
          uploadedAt: f.uploadedAt,
        })),
      })));
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findAllSubmissions]", err);
      return Err("Greška pri učitavanju predaja", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    try {
      const rows = await this.db
        .select()
        .from(activitySubmissions)
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId)))
        .limit(1);

      if (!rows[0]) return Ok(null);
      const s = rows[0];

      const files = await this.db
        .select()
        .from(submissionFiles)
        .where(eq(submissionFiles.submission_id, s.id))
        .orderBy(asc(submissionFiles.uploadedAt));

      return Ok({
        id:          s.id,
        score:       s.score,
        comment:     s.comment,
        submittedAt: s.submittedAt,
        files:       files.map(f => ({
          id:         f.id,
          fileName:   f.fileName,
          mimeType:   f.mimeType,
          size:       f.size,
          uploadedAt: f.uploadedAt,
        })),
      });
    } catch (err) {
      getAppLogger().error("[PracticalActivityRepository.findMySubmission]", err);
      return Err("Greška pri učitavanju predaje", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
