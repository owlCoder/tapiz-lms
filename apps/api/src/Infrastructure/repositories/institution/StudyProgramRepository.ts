import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { studyPrograms } from "../../db/schema";
import type { StudyProgram } from "../../../Domain/models/StudyProgram";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import { ErrorCode, MessageCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";
import { getOrSet, invalidate as valkeyInvalidate } from "../../cache/cacheHelper";

function rowToModel(row: typeof studyPrograms.$inferSelect): StudyProgram {
  return {
    id: row.id,
    facultyId: row.facultyId,
    name: row.name,
    shortName: row.shortName,
    fullName: row.fullName ?? null,
    englishName: row.englishName ?? null,
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

const STUDY_PROGRAMS_TTL = 5 * 60; // 5 minutes
const studyProgramsKey = (facultyId: number) => `study_programs:active:${facultyId}`;

export class StudyProgramRepository implements IStudyProgramRepository {
  constructor(private readonly db: Db) {}

  async findByFaculty(facultyId: number): Promise<Result<StudyProgram[]>> {
    try {
      const rows = await this.db.select().from(studyPrograms)
        .where(eq(studyPrograms.facultyId, facultyId))
        .orderBy(studyPrograms.name);
      return Ok(rows.map(rowToModel));
    } catch {
      return Err("Greška pri učitavanju smerova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findActiveByFaculty(facultyId: number): Promise<Result<StudyProgram[]>> {
    try {
      const data = await getOrSet(
        studyProgramsKey(facultyId),
        STUDY_PROGRAMS_TTL,
        async () => {
          const rows = await this.db.select().from(studyPrograms)
            .where(and(eq(studyPrograms.facultyId, facultyId), eq(studyPrograms.isActive, true)))
            .orderBy(studyPrograms.name);
          return rows.map(rowToModel);
        },
      );
      return Ok(data);
    } catch {
      return Err("Greška pri učitavanju smerova", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<StudyProgram | null>> {
    try {
      const rows = await this.db.select().from(studyPrograms)
        .where(eq(studyPrograms.id, id)).limit(1);
      return Ok(rows[0] ? rowToModel(rows[0]) : null);
    } catch {
      return Err("Greška pri učitavanju smera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async create(data: Omit<StudyProgram, "id" | "createdAt">): Promise<Result<StudyProgram>> {
    try {
      const [row] = await this.db.insert(studyPrograms).values({
        facultyId: data.facultyId,
        name: data.name,
        shortName: data.shortName,
        fullName: data.fullName ?? null,
        englishName: data.englishName ?? null,
        isActive: data.isActive ?? true,
      }).returning();
      await valkeyInvalidate(studyProgramsKey(data.facultyId));
      return Ok(rowToModel(row));
    } catch {
      return Err("Greška pri kreiranju smera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async update(
    id: number,
    data: Partial<Pick<StudyProgram, "name" | "shortName" | "fullName" | "englishName">>,
  ): Promise<Result<StudyProgram>> {
    try {
      const [row] = await this.db.update(studyPrograms)
        .set(data)
        .where(eq(studyPrograms.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.PROGRAM_NOT_FOUND);
      await valkeyInvalidate(studyProgramsKey(row.facultyId));
      return Ok(rowToModel(row));
    } catch {
      return Err("Greška pri ažuriranju smera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async setActive(id: number, isActive: boolean): Promise<Result<StudyProgram>> {
    try {
      const [row] = await this.db.update(studyPrograms)
        .set({ isActive })
        .where(eq(studyPrograms.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.PROGRAM_NOT_FOUND);
      await valkeyInvalidate(studyProgramsKey(row.facultyId));
      return Ok(rowToModel(row));
    } catch {
      return Err("Greška pri ažuriranju smera", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
