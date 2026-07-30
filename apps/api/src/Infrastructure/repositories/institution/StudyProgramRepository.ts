import { eq, and } from "drizzle-orm";
import type { Db } from "../../db/index";
import { studyPrograms } from "../../db/schema";
import type { StudyProgram } from "../../../Domain/models/StudyProgram";
import type { IStudyProgramRepository } from "../../../Domain/repositories/institution/IStudyProgramRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCode, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { getOrSet, invalidate as valkeyInvalidate } from "../../cache/cacheHelper";
import { repoTry } from "../repoTry";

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

  findByFaculty(facultyId: number): Promise<Result<StudyProgram[]>> {
    return repoTry("StudyProgramRepository.findByFaculty", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(studyPrograms)
        .where(eq(studyPrograms.facultyId, facultyId))
        .orderBy(studyPrograms.name);
      return rows.map(rowToModel);
    });
  }

  findActiveByFaculty(facultyId: number): Promise<Result<StudyProgram[]>> {
    return repoTry("StudyProgramRepository.findActiveByFaculty", MessageCode.INTERNAL_ERROR, async () => {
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
      return data;
    });
  }

  findById(id: number): Promise<Result<StudyProgram | null>> {
    return repoTry("StudyProgramRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(studyPrograms)
        .where(eq(studyPrograms.id, id)).limit(1);
      return rows[0] ? rowToModel(rows[0]) : null;
    });
  }

  create(data: Omit<StudyProgram, "id" | "createdAt">): Promise<Result<StudyProgram>> {
    return repoTry("StudyProgramRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.insert(studyPrograms).values({
        facultyId: data.facultyId,
        name: data.name,
        shortName: data.shortName,
        fullName: data.fullName ?? null,
        englishName: data.englishName ?? null,
        isActive: data.isActive ?? true,
      }).returning();
      await valkeyInvalidate(studyProgramsKey(data.facultyId));
      return rowToModel(row);
    });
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
    } catch (e) {
      getAppLogger().error("[StudyProgramRepository.update]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  setActive(id: number, isActive: boolean): Promise<Result<StudyProgram>> {
    return repoTry("StudyProgramRepository.setActive", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.update(studyPrograms)
        .set({ isActive })
        .where(eq(studyPrograms.id, id))
        .returning();
      if (!row) return ErrCode(MessageCode.PROGRAM_NOT_FOUND);
      await valkeyInvalidate(studyProgramsKey(row.facultyId));
      return rowToModel(row);
    });
  }
}
