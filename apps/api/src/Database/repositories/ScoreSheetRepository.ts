import { DataSource, Repository } from "typeorm";
import { ScoreSheet } from "../../entities/ScoreSheet";
import { ScoreColumn } from "../../entities/ScoreColumn";
import { ScoreRow } from "../../entities/ScoreRow";
import { ScoreCell } from "../../entities/ScoreCell";
import { IScoreSheetRepository, SubjectWithSheets, EnrolledStudentRow } from "../../Domain/repositories/IScoreSheetRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { Result, Ok, Err } from "../../core/Result";

interface RawSubjectSheetRow {
  subject_id: number;
  subject_name: string;
  subject_code: string;
  absence_threshold: number;
  sheet_id: number | null;
  sheet_name: string | null;
  academic_year: string | null;
}

export class ScoreSheetRepository implements IScoreSheetRepository {
  private readonly sheetRepo: Repository<ScoreSheet>;
  private readonly colRepo: Repository<ScoreColumn>;
  private readonly rowRepo: Repository<ScoreRow>;
  private readonly cellRepo: Repository<ScoreCell>;

  constructor(dataSource: DataSource) {
    this.sheetRepo = dataSource.getRepository(ScoreSheet);
    this.colRepo = dataSource.getRepository(ScoreColumn);
    this.rowRepo = dataSource.getRepository(ScoreRow);
    this.cellRepo = dataSource.getRepository(ScoreCell);
  }

  async listBySubject(subjectId: number): Promise<Result<ScoreSheet[]>> {
    try {
      return Ok(await this.sheetRepo.find({
        where: { subject: { id: subjectId } },
        order: { createdAt: "DESC" },
        relations: ["columns"],
      }));
    } catch {
      return Err("Greška pri učitavanju tabela", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * Single JOIN query replaces the previous Promise.all(subjects.map(...)) N+1 loop.
   * Returns every subject the student is enrolled in that has at least one sheet,
   * grouped in application memory.
   */
  async listSubjectsWithSheetsByStudentId(studentId: number): Promise<Result<SubjectWithSheets[]>> {
    try {
      const rows = await this.sheetRepo.manager.query<RawSubjectSheetRow[]>(
        `SELECT
           sub.id          AS subject_id,
           sub.name        AS subject_name,
           sub.code        AS subject_code,
           sub."absenceThreshold" AS absence_threshold,
           ss.id           AS sheet_id,
           ss.name         AS sheet_name,
           ss."academicYear" AS academic_year
         FROM student_subjects stsu
         JOIN subjects sub    ON sub.id = stsu.subject_id
         LEFT JOIN score_sheets ss ON ss.subject_id = sub.id AND ss."isActive" = true
         WHERE stsu.student_id = $1
         ORDER BY sub.name ASC, ss."createdAt" DESC`,
        [studentId],
      );

      // Group by subject, collect sheets per subject
      const map = new Map<number, SubjectWithSheets>();
      for (const row of rows) {
        if (!map.has(row.subject_id)) {
          map.set(row.subject_id, {
            subject: {
              id: row.subject_id,
              name: row.subject_name,
              code: row.subject_code,
              absenceThreshold: row.absence_threshold,
            },
            sheets: [],
          });
        }
        if (row.sheet_id !== null && row.sheet_name !== null && row.academic_year !== null) {
          map.get(row.subject_id)!.sheets.push({
            id: row.sheet_id,
            name: row.sheet_name,
            academicYear: row.academic_year,
          });
        }
      }

      // Only return subjects that have at least one sheet
      return Ok([...map.values()].filter((g) => g.sheets.length > 0));
    } catch {
      return Err("Greška pri učitavanju tabela", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getSheetFull(sheetId: number): Promise<Result<ScoreSheet | null>> {
    try {
      return Ok(await this.sheetRepo.findOne({
        where: { id: sheetId },
        relations: ["subject", "subject.assistant", "columns", "rows", "rows.cells", "rows.cells.column"],
      }));
    } catch {
      return Err("Greška pri učitavanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createSheet(data: Partial<ScoreSheet>): Promise<Result<ScoreSheet>> {
    try {
      return Ok(await this.sheetRepo.save(this.sheetRepo.create(data)));
    } catch {
      return Err("Greška pri kreiranju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteSheet(sheetId: number): Promise<Result<void>> {
    try {
      await this.sheetRepo.delete(sheetId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async renameSheet(sheetId: number, name: string): Promise<Result<void>> {
    try {
      await this.sheetRepo.update(sheetId, { name });
      return Ok(undefined);
    } catch {
      return Err("Greška pri preimenovanju tabele", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addColumn(data: Partial<ScoreColumn>): Promise<Result<ScoreColumn>> {
    try {
      return Ok(await this.colRepo.save(this.colRepo.create(data)));
    } catch {
      return Err("Greška pri dodavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateColumn(colId: number, updates: Partial<ScoreColumn>): Promise<Result<void>> {
    try {
      await this.colRepo.update(colId, updates);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async reorderColumns(orderedIds: number[]): Promise<Result<void>> {
    try {
      // Single query using unnest instead of N sequential UPDATEs
      const positions = orderedIds.map((_, i) => i);
      await this.colRepo.manager.query(
        `UPDATE score_columns AS sc
         SET position = v.position
         FROM (SELECT unnest($1::int[]) AS id, unnest($2::int[]) AS position) AS v
         WHERE sc.id = v.id`,
        [orderedIds, positions],
      );
      return Ok(undefined);
    } catch {
      return Err("Greška pri preuređivanju kolona", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteColumn(colId: number): Promise<Result<void>> {
    try {
      await this.colRepo.delete(colId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findColumnById(colId: number): Promise<Result<ScoreColumn | null>> {
    try {
      return Ok(await this.colRepo.findOne({ where: { id: colId }, relations: ["sheet", "sheet.subject"] }));
    } catch {
      return Err("Greška pri učitavanju kolone", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async addRow(data: Partial<ScoreRow>): Promise<Result<ScoreRow>> {
    try {
      return Ok(await this.rowRepo.save(this.rowRepo.create(data)));
    } catch {
      return Err("Greška pri dodavanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteRow(rowId: number): Promise<Result<void>> {
    try {
      await this.rowRepo.delete(rowId);
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findRowById(rowId: number): Promise<Result<ScoreRow | null>> {
    try {
      return Ok(await this.rowRepo.findOne({ where: { id: rowId }, relations: ["sheet", "sheet.subject"] }));
    } catch {
      return Err("Greška pri učitavanju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async upsertCell(rowId: number, columnId: number, value: string): Promise<Result<void>> {
    try {
      // Single round-trip using INSERT ... ON CONFLICT DO UPDATE
      // Relies on the unique index idx_score_cells_row_col (row_id, column_id)
      await this.cellRepo.manager.query(
        `INSERT INTO score_cells (row_id, column_id, value)
         VALUES ($1, $2, $3)
         ON CONFLICT (row_id, column_id)
         DO UPDATE SET value = EXCLUDED.value`,
        [rowId, columnId, value],
      );
      return Ok(undefined);
    } catch {
      return Err("Greška pri čuvanju vrednosti", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>> {
    try {
      const rows = await this.sheetRepo.manager.query<EnrolledStudentRow[]>(
        `SELECT s.id, s."firstName", s."lastName", s."indexNumber", s.smer, s."enrollmentYear"
         FROM students s
         JOIN student_subjects ss ON ss.student_id = s.id
         WHERE ss.subject_id = $1`,
        [subjectId],
      );
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async updateRow(rowId: number, data: Partial<ScoreRow>): Promise<Result<void>> {
    try {
      await this.rowRepo.update(rowId, data);
      return Ok(undefined);
    } catch {
      return Err("Greška pri ažuriranju reda", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}

