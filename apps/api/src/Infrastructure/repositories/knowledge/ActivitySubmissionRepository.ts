import { eq, and, asc, inArray, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { activitySubmissions, submissionFiles, students, practicalActivities, subjects } from "../../db/schema";
import { ActivitySubmission } from "../../../Domain/models/attendance/ActivitySubmission";
import { SubmissionFile } from "../../../Domain/models/attendance/SubmissionFile";
import type { IActivitySubmissionRepository } from "../../../Domain/repositories/knowledge/practical/IActivitySubmissionRepository";
import type { SubmissionDto, MySubmissionDto, GradeSubmissionDto, UngradedSubmissionDto } from "../../../Domain/dto/knowledge/PracticalActivityDto";
import { isNull } from "drizzle-orm";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { rowToSubmission, rowToFile } from "./practicalActivityRowMappers";
import { insertAndReturn } from "../shared/mysqlWrites";

export class ActivitySubmissionRepository implements IActivitySubmissionRepository {
  constructor(private readonly db: Db, private readonly logger: ILogger) {}

  async findOrCreateSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission>> {
    try {
      const existing = await this.db.select().from(activitySubmissions)
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId)))
        .limit(1);
      if (existing[0]) return Ok(rowToSubmission(existing[0]));
      await this.db.insert(activitySubmissions).values({ activity_id: activityId, student_id: studentId })
        .onDuplicateKeyUpdate({ set: { student_id: sql`${activitySubmissions.student_id}` } });
      const [row] = await this.db.select().from(activitySubmissions)
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId))).limit(1);
      if (!row) throw new Error("Submission upsert returned no row");
      return Ok(rowToSubmission(row));
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findOrCreateSubmission]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findSubmission(activityId: number, studentId: number): Promise<Result<ActivitySubmission | null>> {
    try {
      const rows = await this.db.select().from(activitySubmissions)
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId)))
        .limit(1);
      return Ok(rows[0] ? rowToSubmission(rows[0]) : null);
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findSubmission]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findSubmissionById(submissionId: number): Promise<Result<ActivitySubmission | null>> {
    try {
      const rows = await this.db.select().from(activitySubmissions).where(eq(activitySubmissions.id, submissionId)).limit(1);
      return Ok(rows[0] ? rowToSubmission(rows[0]) : null);
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findSubmissionById]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async addSubmissionFile(submissionId: number, fileId: string, fileName: string, mimeType: string, size: number, contentHash: string): Promise<Result<SubmissionFile>> {
    try {
      const row = await insertAndReturn(this.db, submissionFiles, { submission_id: submissionId, fileId, fileName, mimeType, size, contentHash });
      return Ok(rowToFile(row));
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.addSubmissionFile]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findDuplicateGroups(activityId: number): Promise<Result<{ contentHash: string; files: { submissionId: number; studentId: number; studentName: string; fileId: number; fileName: string }[] }[]>> {
    try {
      const rows = await this.db
        .select({
          contentHash: submissionFiles.contentHash,
          submissionId: activitySubmissions.id,
          studentId: activitySubmissions.student_id,
          firstName: students.firstName,
          lastName: students.lastName,
          fileId: submissionFiles.id,
          fileName: submissionFiles.fileName,
        })
        .from(submissionFiles)
        .innerJoin(activitySubmissions, eq(activitySubmissions.id, submissionFiles.submission_id))
        .innerJoin(students, eq(students.id, activitySubmissions.student_id))
        .where(and(eq(activitySubmissions.activity_id, activityId), sql`${submissionFiles.contentHash} IS NOT NULL`));

      const byHash = new Map<string, typeof rows>();
      for (const r of rows) {
        const hash = r.contentHash!;
        const list = byHash.get(hash) ?? [];
        list.push(r);
        byHash.set(hash, list);
      }

      const groups = [...byHash.entries()]
        .filter(([, files]) => files.length > 1)
        .map(([contentHash, files]) => ({
          contentHash,
          files: files.map(f => ({ submissionId: f.submissionId, studentId: f.studentId, studentName: `${f.firstName} ${f.lastName}`, fileId: f.fileId, fileName: f.fileName })),
        }));

      return Ok(groups);
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findDuplicateGroups]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async deleteSubmissionFile(fileId: number, submissionId: number): Promise<Result<void>> {
    try {
      await this.db.delete(submissionFiles).where(and(eq(submissionFiles.id, fileId), eq(submissionFiles.submission_id, submissionId)));
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.deleteSubmissionFile]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findSubmissionFile(fileId: number): Promise<Result<SubmissionFile | null>> {
    try {
      const rows = await this.db.select().from(submissionFiles).where(eq(submissionFiles.id, fileId)).limit(1);
      return Ok(rows[0] ? rowToFile(rows[0]) : null);
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findSubmissionFile]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findSubmissionFiles(submissionId: number): Promise<Result<SubmissionFile[]>> {
    try {
      const rows = await this.db.select().from(submissionFiles).where(eq(submissionFiles.submission_id, submissionId)).orderBy(asc(submissionFiles.uploadedAt));
      return Ok(rows.map(rowToFile));
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findSubmissionFiles]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async gradeSubmission(submissionId: number, dto: GradeSubmissionDto): Promise<Result<void>> {
    try {
      const values: Partial<typeof activitySubmissions.$inferInsert> = { updatedAt: new Date() };
      if (dto.score   !== undefined) values.score   = dto.score;
      if (dto.comment !== undefined) values.comment = dto.comment;
      await this.db.update(activitySubmissions).set(values).where(eq(activitySubmissions.id, submissionId));
      return Ok(undefined);
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.gradeSubmission]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findAllSubmissions(activityId: number): Promise<Result<SubmissionDto[]>> {
    try {
      const submRows = await this.db.select({
        id: activitySubmissions.id, student_id: activitySubmissions.student_id,
        score: activitySubmissions.score, comment: activitySubmissions.comment,
        submittedAt: activitySubmissions.submittedAt,
        firstName: students.firstName, lastName: students.lastName,
        indexNumber: students.indexNumber, smer: students.smer, enrollmentYear: students.enrollmentYear,
      })
        .from(activitySubmissions)
        .innerJoin(students, eq(students.id, activitySubmissions.student_id))
        .where(eq(activitySubmissions.activity_id, activityId))
        .orderBy(asc(students.lastName));

      const submIds = submRows.map(s => s.id);
      const allFiles = submIds.length > 0
        ? await this.db.select().from(submissionFiles).where(inArray(submissionFiles.submission_id, submIds)).orderBy(asc(submissionFiles.uploadedAt))
        : [];

      const filesBySubmission = new Map<number, typeof allFiles>();
      for (const f of allFiles) {
        const list = filesBySubmission.get(f.submission_id) ?? [];
        list.push(f);
        filesBySubmission.set(f.submission_id, list);
      }

      return Ok(submRows.map(s => ({
        id: s.id, studentId: s.student_id,
        studentName: `${s.firstName} ${s.lastName}`,
        indexNumber: String(s.indexNumber), smer: s.smer, enrollmentYear: s.enrollmentYear,
        score: s.score, comment: s.comment, submittedAt: s.submittedAt,
        files: (filesBySubmission.get(s.id) ?? []).map(f => ({ id: f.id, fileName: f.fileName, mimeType: f.mimeType, size: f.size, uploadedAt: f.uploadedAt })),
      })));
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findAllSubmissions]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findAllSubmissionFilesByActivity(activityId: number): Promise<Result<SubmissionFile[]>> {
    try {
      const submIds = await this.db.select({ id: activitySubmissions.id }).from(activitySubmissions)
        .where(eq(activitySubmissions.activity_id, activityId));
      if (submIds.length === 0) return Ok([]);
      const rows = await this.db.select().from(submissionFiles)
        .where(inArray(submissionFiles.submission_id, submIds.map(s => s.id)));
      return Ok(rows.map(rowToFile));
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findAllSubmissionFilesByActivity]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findMySubmission(activityId: number, studentId: number): Promise<Result<MySubmissionDto | null>> {
    try {
      const rows = await this.db
        .select({
          id:          activitySubmissions.id,
          score:       activitySubmissions.score,
          comment:     activitySubmissions.comment,
          submittedAt: activitySubmissions.submittedAt,
          fileId:       submissionFiles.id,
          fileName:     submissionFiles.fileName,
          mimeType:     submissionFiles.mimeType,
          size:         submissionFiles.size,
          fileUploadedAt: submissionFiles.uploadedAt,
        })
        .from(activitySubmissions)
        .leftJoin(submissionFiles, eq(submissionFiles.submission_id, activitySubmissions.id))
        .where(and(eq(activitySubmissions.activity_id, activityId), eq(activitySubmissions.student_id, studentId)))
        .orderBy(asc(submissionFiles.uploadedAt));

      if (!rows[0]) return Ok(null);
      const first = rows[0];
      return Ok({
        id: first.id, score: first.score, comment: first.comment, submittedAt: first.submittedAt,
        files: rows
          .filter(r => r.fileId != null)
          .map(r => ({ id: r.fileId!, fileName: r.fileName!, mimeType: r.mimeType!, size: r.size!, uploadedAt: r.fileUploadedAt! })),
      });
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findMySubmission]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }

  async findUngradedSubmissionsForAssistant(assistantId: number): Promise<Result<UngradedSubmissionDto[]>> {
    try {
      const rows = await this.db.select({
        submissionId: activitySubmissions.id,
        activityId: practicalActivities.id,
        activityTitle: practicalActivities.title,
        subjectId: subjects.id,
        subjectName: subjects.name,
        studentId: students.id,
        firstName: students.firstName, lastName: students.lastName,
        submittedAt: activitySubmissions.submittedAt,
        deadline: practicalActivities.uploadsCloseAt,
      })
        .from(activitySubmissions)
        .innerJoin(practicalActivities, eq(practicalActivities.id, activitySubmissions.activity_id))
        .innerJoin(subjects, eq(subjects.id, practicalActivities.subject_id))
        .innerJoin(students, eq(students.id, activitySubmissions.student_id))
        .where(and(eq(practicalActivities.assistant_id, assistantId), isNull(activitySubmissions.score)))
        .orderBy(asc(activitySubmissions.submittedAt));

      return Ok(rows.map(r => ({
        submissionId: r.submissionId,
        activityId: r.activityId,
        activityTitle: r.activityTitle,
        subjectId: r.subjectId,
        subjectName: r.subjectName,
        studentId: r.studentId,
        studentName: `${r.firstName} ${r.lastName}`,
        submittedAt: r.submittedAt,
        deadline: r.deadline,
      })));
    } catch (err) {
      this.logger.error("[ActivitySubmissionRepository.findUngradedSubmissionsForAssistant]", err);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, err);
    }
  }
}
