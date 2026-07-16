import { eq, asc } from "drizzle-orm";
import type { Db } from "../../db/index";
import { syllabusWeeks, type SyllabusWeekRow } from "../../db/schema";
import type { ISyllabusRepository } from "../../../Domain/repositories/syllabus/ISyllabusRepository";
import type { CreateSyllabusWeekDto, SyllabusWeekDto, UpdateSyllabusWeekDto } from "../../../Domain/dto/syllabus/SyllabusDto";
import { Ok, Err, ErrCode, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";

function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "23505";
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

  async listBySubject(subjectId: number): Promise<Result<SyllabusWeekDto[]>> {
    try {
      const rows = await this.db.select().from(syllabusWeeks)
        .where(eq(syllabusWeeks.subject_id, subjectId))
        .orderBy(asc(syllabusWeeks.weekNumber));
      return Ok(rows.map((r) => this.map(r)));
    } catch {
      return Err("Greška pri učitavanju plana rada", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(subjectId: number, dto: CreateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>> {
    try {
      const [row] = await this.db.insert(syllabusWeeks)
        .values({
          subject_id: subjectId,
          weekNumber: dto.weekNumber,
          title: dto.title,
          description: dto.description ?? "",
          materialIds: dto.materialIds ?? [],
        })
        .returning();
      return Ok(this.map(row));
    } catch (e) {
      if (isUniqueViolation(e)) return ErrCode(MessageCode.SYLLABUS_WEEK_EXISTS);
      return Err("Greška pri kreiranju nedelje plana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getById(id: number): Promise<Result<SyllabusWeekDto>> {
    try {
      const [row] = await this.db.select().from(syllabusWeeks).where(eq(syllabusWeeks.id, id));
      if (!row) return ErrCode(MessageCode.SYLLABUS_WEEK_NOT_FOUND);
      return Ok(this.map(row));
    } catch {
      return Err("Greška pri učitavanju nedelje plana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(id: number, dto: UpdateSyllabusWeekDto): Promise<Result<SyllabusWeekDto>> {
    try {
      const updates: Partial<typeof syllabusWeeks.$inferInsert> = { updatedAt: new Date() };
      if (dto.weekNumber !== undefined) updates.weekNumber = dto.weekNumber;
      if (dto.title !== undefined) updates.title = dto.title;
      if (dto.description !== undefined) updates.description = dto.description;
      if (dto.materialIds !== undefined) updates.materialIds = dto.materialIds;
      const [row] = await this.db.update(syllabusWeeks)
        .set(updates)
        .where(eq(syllabusWeeks.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.SYLLABUS_WEEK_NOT_FOUND);
      return Ok(this.map(row));
    } catch (e) {
      if (isUniqueViolation(e)) return ErrCode(MessageCode.SYLLABUS_WEEK_EXISTS);
      return Err("Greška pri ažuriranju nedelje plana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async delete(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(syllabusWeeks).where(eq(syllabusWeeks.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju nedelje plana", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
