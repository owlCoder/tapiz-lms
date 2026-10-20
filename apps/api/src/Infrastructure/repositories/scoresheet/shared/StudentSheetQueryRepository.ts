import { sql } from "drizzle-orm";
import type { Db } from "../../../db/index";
import { Result } from "../../../../shared/result";
import { MessageCode } from "../../../../shared/errorCode";
import { SubjectWithSheets } from "../../../../Domain/dto/scoresheet/SubjectWithSheets";
import { IStudentSheetQueryRepository } from "../../../../Domain/repositories/scoresheet/shared/IStudentSheetQueryRepository";
import { repoTry } from "../../repoTry";

function toNumber(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toStringSafe(value: unknown): string {
  return value == null ? "" : String(value);
}

export class StudentSheetQueryRepository implements IStudentSheetQueryRepository {
  constructor(private readonly db: Db) {}

  listSubjectsWithSheetsByStudentId(studentId: number): Promise<Result<SubjectWithSheets[]>> {
    return repoTry("StudentSheetQueryRepository.listSubjectsWithSheetsByStudentId", MessageCode.INTERNAL_ERROR, async () => {
      const [result] = await this.db.execute(
        sql`SELECT
              s.id as subject_id, s.name as subject_name, s.code, s.absenceThreshold,
              sh.id as sheet_id, sh.name as sheet_name, sh.academicYear
            FROM student_subjects ss
            JOIN subjects s ON s.id = ss.subject_id
            JOIN score_sheets sh ON sh.subject_id = s.id
            WHERE ss.student_id = ${studentId}
            ORDER BY s.name, sh.id`,
      );
      const map = new Map<number, SubjectWithSheets>();
      for (const row of result as unknown as Array<Record<string, unknown>>) {
        const subjectId = toNumber(row.subject_id);
        if (!map.has(subjectId)) {
          map.set(subjectId, {
            subject: { id: subjectId, name: toStringSafe(row.subject_name), code: toStringSafe(row.code), absenceThreshold: toNumber(row.absenceThreshold) },
            sheets: [],
          });
        }
        map.get(subjectId)?.sheets.push({
          id: toNumber(row.sheet_id),
          name: toStringSafe(row.sheet_name),
          academicYear: toStringSafe(row.academicYear),
        });
      }
      return Array.from(map.values());
    });
  }
}
