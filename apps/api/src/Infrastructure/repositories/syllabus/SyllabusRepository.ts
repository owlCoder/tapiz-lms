import { eq, asc } from "drizzle-orm";
import type { Db } from "../../db/index";
import { syllabusWeeks, type SyllabusWeekRow } from "../../db/schema";
import type { ISyllabusRepository } from "../../../Domain/repositories/syllabus/ISyllabusRepository";
import type { CreateSyllabusWeekDto, SyllabusWeekDto, UpdateSyllabusWeekDto } from "../../../Domain/dto/syllabus/SyllabusDto";
import { Ok, ErrCode, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { MessageCode } from "../../../shared/errorCode";
import { isDuplicateKeyError } from "../../../shared/databaseErrors";
import { repoTry } from "../repoTry";
import { insertAndReturn, updateAndReturn } from "../shared/mysqlWrites";

function isUniqueViolation(e: unknown): boolean {
  return isDuplicateKeyError(e);
}

export class SyllabusRepository implements ISyllabusRepository {
  constructor(private readonly db: Db) {}

  private map(row: SyllabusWeekRow): SyllabusWeekDto {
    return {
      id: row.id,
      subjectId: row.subject_id,
      weekNumber: row.weekNumber,
      title: row.title,
      description: row.description,
      materialIds: Array.isArray(row.materialIds) ? (row.materialIds as number[]) : [],
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  listBySubject(subjectId: number): Promise<Result<SyllabusWeekDto[]>> {
    return repoTry("SyllabusRepository.listBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(syllabusWeeks)
        .where(eq(syllabusWeeks.subject_id, subjectId))
        .orderBy(asc(syllabusWeeks.weekNumber));
      return rows.map((r) => this.map(r));
    });
  }

  async create(subjectId: number, dto: CreateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>> {
    try {
      const row = await insertAndReturn(this.db, syllabusWeeks, {
          subject_id: subjectId,
          weekNumber: dto.weekNumber,
          title: dto.title,
          description: dto.description ?? "",
          materialIds: dto.materialIds ?? [],
        });
      return Ok(this.map(row));
    } catch (e) {
      if (isUniqueViolation(e)) return ErrCode(MessageCode.SYLLABUS_WEEK_EXISTS);
      getAppLogger().error("[SyllabusRepository.create]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  getById(id: number): Promise<Result<SyllabusWeekDto>> {
    return repoTry("SyllabusRepository.getById", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(syllabusWeeks).where(eq(syllabusWeeks.id, id));
      if (!row) return ErrCode(MessageCode.SYLLABUS_WEEK_NOT_FOUND);
      return this.map(row);
    });
  }

  async update(id: number, dto: UpdateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>> {
    try {
      const updates: Partial<typeof syllabusWeeks.$inferInsert> = { updatedAt: new Date() };
      if (dto.weekNumber !== undefined) updates.weekNumber = dto.weekNumber;
      if (dto.title !== undefined) updates.title = dto.title;
      if (dto.description !== undefined) updates.description = dto.description;
      if (dto.materialIds !== undefined) updates.materialIds = dto.materialIds;
      const [row] = await updateAndReturn(this.db, syllabusWeeks, updates, eq(syllabusWeeks.id, id));
      if (!row) return ErrCode(MessageCode.SYLLABUS_WEEK_NOT_FOUND);
      return Ok(this.map(row));
    } catch (e) {
      if (isUniqueViolation(e)) return ErrCode(MessageCode.SYLLABUS_WEEK_EXISTS);
      getAppLogger().error("[SyllabusRepository.update]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  delete(id: number): Promise<Result<void>> {
    return repoTry("SyllabusRepository.delete", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(syllabusWeeks).where(eq(syllabusWeeks.id, id));
      return;
    });
  }
}
