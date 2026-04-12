import { DataSource } from "typeorm";
import { Result, Ok, Err } from "../core/Result";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import type { IBackupService } from "../Domain/services/IBackupService";
import type { ISubjectAssistantRepository } from "../Domain/repositories/ISubjectAssistantRepository";
import { SubjectBackupDto, RestoreResult } from "../Domain/dto/SubjectBackupDto";
import { Subject } from "../entities/Subject";
import { Session } from "../entities/Session";
import { Attendance } from "../entities/Attendance";
import { ScoreSheet } from "../entities/ScoreSheet";
import { ScoreColumn } from "../entities/ScoreColumn";
import { ScoreRow } from "../entities/ScoreRow";
import { ScoreCell } from "../entities/ScoreCell";
import { StudentSubject } from "../entities/StudentSubject";
import { Student } from "../entities/Student";
import { Assistant } from "../entities/Assistant";

export class BackupService implements IBackupService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly subjectAssistantRepo: ISubjectAssistantRepository,
  ) {}

  // ─── exportSubject ─────────────────────────────────────────────────────────
  // 8 total queries regardless of data size (no N+1 loops).
  // Uses getRawAndEntities() to read FK columns from raw SQL rows,
  // since TypeORM only hydrates relation objects when you explicitly join them.

  async exportSubject(assistantId: number, subjectId: number): Promise<Result<SubjectBackupDto>> {
    try {
      const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
      if (!accessResult.ok || !accessResult.value) {
        return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
      }

      // 1. Subject
      const subjectRepo = this.dataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      // 2. Enrolled students — full profile including passwordHash so accounts
      //    can be restored on a different instance without re-registration.
      const ssRepo = this.dataSource.getRepository(StudentSubject);
      const enrollments = await ssRepo.find({
        where: { subject: { id: subjectId } },
        relations: ["student"],
        order: { enrolledAt: "ASC" },
      });
      const enrolledStudents = enrollments.map((e) => ({
        id: e.student.id,
        firstName: e.student.firstName,
        lastName: e.student.lastName,
        indexNumber: e.student.indexNumber,
        email: e.student.email,
        passwordHash: e.student.passwordHash,
        smer: e.student.smer,
        enrollmentYear: e.student.enrollmentYear,
        isActive: e.student.isActive,
        twoFactorEnabled: e.student.twoFactorEnabled,
      }));

      // 3. Sessions
      const sessionRepo = this.dataSource.getRepository(Session);
      const sessions = await sessionRepo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
      });
      const sessionIds = sessions.map((s) => s.id);

      // 4. All attendances in one query — group by raw session_id.
      //    getRawAndEntities() gives both the hydrated entity and the raw SQL
      //    row so we can read a_session_id without an extra join.
      const attendanceRepo = this.dataSource.getRepository(Attendance);
      const attendancesBySession = new Map<number, Attendance[]>();

      if (sessionIds.length > 0) {
        const { entities: attEntities, raw: attRaw } = await attendanceRepo
          .createQueryBuilder("a")
          .leftJoinAndSelect("a.student", "student")
          .where("a.session_id IN (:...sessionIds)", { sessionIds })
          .orderBy("a.recordedAt", "ASC")
          .getRawAndEntities();

        for (let i = 0; i < attEntities.length; i++) {
          const sid = attRaw[i].a_session_id as number;
          if (!attendancesBySession.has(sid)) attendancesBySession.set(sid, []);
          attendancesBySession.get(sid)!.push(attEntities[i]);
        }
      }

      const sessionsData = sessions.map((session) => ({
        sessionNumber: session.sessionNumber,
        createdAt: session.createdAt.toISOString(),
        attendances: (attendancesBySession.get(session.id) ?? []).map((a) => ({
          studentId: a.student.id, // backup-internal id — matched during restore
          recordedAt: a.recordedAt.toISOString(),
        })),
      }));

      // 5. Score sheets
      const sheetRepo = this.dataSource.getRepository(ScoreSheet);
      const sheets = await sheetRepo.find({
        where: { subject: { id: subjectId } },
        order: { createdAt: "ASC" },
      });
      const sheetIds = sheets.map((s) => s.id);

      const colRepo = this.dataSource.getRepository(ScoreColumn);
      const rowRepo = this.dataSource.getRepository(ScoreRow);
      const cellRepo = this.dataSource.getRepository(ScoreCell);

      const columnsBySheet = new Map<number, ScoreColumn[]>();
      const rowsBySheet = new Map<number, ScoreRow[]>();
      const cellsByRow = new Map<number, ScoreCell[]>();

      if (sheetIds.length > 0) {
        // 6. All columns
        const { entities: colEntities, raw: colRaw } = await colRepo
          .createQueryBuilder("c")
          .where("c.sheet_id IN (:...sheetIds)", { sheetIds })
          .orderBy("c.position", "ASC")
          .getRawAndEntities();

        for (let i = 0; i < colEntities.length; i++) {
          const sid = colRaw[i].c_sheet_id as number;
          if (!columnsBySheet.has(sid)) columnsBySheet.set(sid, []);
          columnsBySheet.get(sid)!.push(colEntities[i]);
        }

        // 7. All rows
        const { entities: rowEntities, raw: rowRaw } = await rowRepo
          .createQueryBuilder("r")
          .where("r.sheet_id IN (:...sheetIds)", { sheetIds })
          .orderBy("r.position", "ASC")
          .getRawAndEntities();

        for (let i = 0; i < rowEntities.length; i++) {
          const sid = rowRaw[i].r_sheet_id as number;
          if (!rowsBySheet.has(sid)) rowsBySheet.set(sid, []);
          rowsBySheet.get(sid)!.push(rowEntities[i]);
        }

        // 8. All cells
        const rowIds = rowEntities.map((r) => r.id);
        if (rowIds.length > 0) {
          const { entities: cellEntities, raw: cellRaw } = await cellRepo
            .createQueryBuilder("cell")
            .leftJoinAndSelect("cell.column", "column")
            .where("cell.row_id IN (:...rowIds)", { rowIds })
            .getRawAndEntities();

          for (let i = 0; i < cellEntities.length; i++) {
            const rid = cellRaw[i].cell_row_id as number;
            if (!cellsByRow.has(rid)) cellsByRow.set(rid, []);
            cellsByRow.get(rid)!.push(cellEntities[i]);
          }
        }
      }

      // Assemble score sheet DTOs
      const scoreSheetsData = sheets.map((sheet) => {
        const columns = columnsBySheet.get(sheet.id) ?? [];
        const rows = rowsBySheet.get(sheet.id) ?? [];
        return {
          name: sheet.name,
          academicYear: sheet.academicYear,
          columns: columns.map((c) => ({
            name: c.name,
            type: c.type,
            formula: c.formula,
            position: c.position,
            maxPoints: c.maxPoints,
            isHidden: c.isHidden,
          })),
          rows: rows.map((row) => {
            const cells = cellsByRow.get(row.id) ?? [];
            return {
              position: row.position,
              studentId: row.studentId, // backup-internal student id
              studentName: row.studentName,
              indexNumber: row.indexNumber,
              transferredFromYear: row.transferredFromYear,
              cells: cells.map((c) => ({
                columnIndex: columns.findIndex((col) => col.id === c.column.id),
                value: c.value,
              })),
            };
          }),
        };
      });

      const backup: SubjectBackupDto = {
        version: 2,
        exportedAt: new Date().toISOString(),
        subject: {
          name: subject.name,
          code: subject.code,
          absenceThreshold: subject.absenceThreshold,
        },
        enrolledStudents,
        sessions: sessionsData,
        scoreSheets: scoreSheetsData,
      };

      return Ok(backup);
    } catch (e) {
      console.error("[BackupService] exportSubject error:", e);
      return Err("Greška pri izvozu podataka predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // ─── restoreSubject ────────────────────────────────────────────────────────
  // Strategy: delete-then-reinsert inside a single transaction.
  //
  // Students are upserted by indexNumber — if a student with that indexNumber
  // already exists their profile is updated; otherwise a new account is created
  // with the backed-up passwordHash (preserving their login credentials).
  //
  // All subject-scoped data (sessions, attendances, enrollments, score sheets)
  // is deleted first, then fully rebuilt from the backup — no merge ambiguity.

  async restoreSubject(
    assistantId: number,
    subjectId: number,
    backup: SubjectBackupDto,
  ): Promise<Result<RestoreResult>> {
    try {
      if (!backup || (backup.version !== 2)) {
        return Err(
          "Nevažeći format backup fajla (podržane verzije: 1, 2)",
          StatusByCode[ErrorCode.VALIDATION],
        );
      }

      const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
      if (!accessResult.ok || !accessResult.value) {
        return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
      }

      let studentsUpserted = 0;
      let sessionsRestored = 0;
      let attendancesRestored = 0;
      let scoreSheetsRestored = 0;

      await this.dataSource.transaction(async (mgr) => {
        const subjectRepo = mgr.getRepository(Subject);
        const studentRepo = mgr.getRepository(Student);
        const ssRepo = mgr.getRepository(StudentSubject);
        const sessionRepo = mgr.getRepository(Session);
        const attendanceRepo = mgr.getRepository(Attendance);
        const assistantRepo = mgr.getRepository(Assistant);
        const sheetRepo = mgr.getRepository(ScoreSheet);
        const colRepo = mgr.getRepository(ScoreColumn);
        const rowRepo = mgr.getRepository(ScoreRow);
        const cellRepo = mgr.getRepository(ScoreCell);

        // ── Verify subject exists ─────────────────────────────────────────────
        const subject = await subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
        if (!subject) throw new Error("NOT_FOUND:Predmet nije pronađen");

        const assistant = await assistantRepo.findOneBy({ id: assistantId });
        if (!assistant) throw new Error("NOT_FOUND:Asistent nije pronađen");

        // ── Update subject metadata ───────────────────────────────────────────
        subject.name = backup.subject.name;
        subject.code = backup.subject.code;
        subject.absenceThreshold = backup.subject.absenceThreshold;
        await subjectRepo.save(subject);

        // ── DELETE all existing subject-scoped data ───────────────────────────
        // Order matters: children before parents.
        //
        // 1. score_cells  (cascade from score_rows via onDelete CASCADE, but
        //    we delete score_sheets explicitly which triggers the cascade)
        // 2. score_sheets  → cascades to score_columns, score_rows, score_cells
        // 3. attendances
        // 4. sessions
        // 5. student_subjects (enrollments)

        const existingSheets = await sheetRepo.find({ where: { subject: { id: subjectId } } });
        if (existingSheets.length > 0) {
          await sheetRepo.remove(existingSheets); // cascades columns/rows/cells
        }

        await attendanceRepo
          .createQueryBuilder()
          .delete()
          .where(
            `session_id IN (
              SELECT id FROM sessions WHERE subject_id = :subjectId
            )`,
            { subjectId },
          )
          .execute();

        await sessionRepo.delete({ subject: { id: subjectId } });
        await ssRepo.delete({ subject: { id: subjectId } });

        // ── Upsert students by indexNumber ────────────────────────────────────
        // backup-id → actual DB id (needed to re-link attendances and score rows)
        const studentIdMap = new Map<number, number>();

        for (const s of backup.enrolledStudents) {
          let student = await studentRepo.findOneBy({ indexNumber: s.indexNumber });

          if (student) {
            // Update mutable profile fields; preserve password if backup has none
            student.firstName = s.firstName;
            student.lastName = s.lastName;
            student.email = s.email;
            student.smer = s.smer;
            student.enrollmentYear = s.enrollmentYear;
            student.isActive = s.isActive ?? student.isActive;
            student.twoFactorEnabled = s.twoFactorEnabled ?? student.twoFactorEnabled;
            if ("passwordHash" in s && s.passwordHash) {
              student.passwordHash = s.passwordHash;
            }
            await studentRepo.save(student);
          } else {
            // Create new account — student did not exist in this DB
            student = await studentRepo.save(
              studentRepo.create({
                firstName: s.firstName,
                lastName: s.lastName,
                indexNumber: s.indexNumber,
                email: s.email,
                passwordHash: s.passwordHash ?? "",
                smer: s.smer,
                enrollmentYear: s.enrollmentYear,
                isActive: s.isActive ?? true,
                twoFactorEnabled: s.twoFactorEnabled ?? false,
              }),
            );
            studentsUpserted++;
          }

          studentIdMap.set(s.id, student.id);
        }

        // ── Re-enroll all students ────────────────────────────────────────────
        const enrollments = [...studentIdMap.values()].map((actualId) => {
          const student = new Student();
          student.id = actualId;
          return ssRepo.create({ student, subject });
        });
        if (enrollments.length) await ssRepo.save(enrollments);

        // ── Restore sessions and attendances ──────────────────────────────────
        for (const sessionData of backup.sessions) {
          const session = await sessionRepo.save(
            sessionRepo.create({
              sessionNumber: sessionData.sessionNumber,
              subject,
              qrToken: `restored-${subjectId}-${sessionData.sessionNumber}-${Date.now()}`,
              qrExpiresAt: new Date(0), // expired — cannot be used for live check-in
              isActive: false,
              createdAt: new Date(sessionData.createdAt),
            }),
          );
          sessionsRestored++;

          const attEntities = sessionData.attendances
            .map((att) => {
              const actualStudentId = studentIdMap.get(att.studentId);
              if (actualStudentId === undefined) return null;
              const student = new Student();
              student.id = actualStudentId;
              return attendanceRepo.create({ student, session, recordedAt: new Date(att.recordedAt) });
            })
            .filter((a): a is Attendance => a !== null);

          if (attEntities.length) {
            await attendanceRepo.save(attEntities);
            attendancesRestored += attEntities.length;
          }
        }

        // ── Restore score sheets ──────────────────────────────────────────────
        for (const sheetData of backup.scoreSheets) {
          const sheet = await sheetRepo.save(
            sheetRepo.create({
              name: sheetData.name,
              academicYear: sheetData.academicYear,
              subject,
              assistant,
              isActive: true,
            }),
          );
          scoreSheetsRestored++;

          // Bulk-insert all columns for this sheet
          const savedColumns = await colRepo.save(
            sheetData.columns.map((c) =>
              colRepo.create({
                name: c.name,
                type: c.type as "text" | "number" | "formula",
                formula: c.formula,
                position: c.position,
                maxPoints: c.maxPoints,
                isHidden: c.isHidden,
                sheet,
              }),
            ),
          );

          for (const rowData of sheetData.rows) {
            // Remap backup-internal studentId to actual DB id
            const actualStudentId =
              rowData.studentId !== null ? studentIdMap.get(rowData.studentId) ?? null : null;

            const row = await rowRepo.save(
              rowRepo.create({
                position: rowData.position,
                studentId: actualStudentId,
                studentName: rowData.studentName,
                indexNumber: rowData.indexNumber,
                transferredFromYear: rowData.transferredFromYear,
                sheet,
              }),
            );

            const cellEntities = rowData.cells
              .map((c) => {
                const col = savedColumns[c.columnIndex];
                if (!col) return null;
                return cellRepo.create({ row, column: col, value: c.value });
              })
              .filter((c): c is ScoreCell => c !== null);

            if (cellEntities.length) await cellRepo.save(cellEntities);
          }
        }
      });

      return Ok({ subjectId, studentsUpserted, sessionsRestored, attendancesRestored, scoreSheetsRestored });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.startsWith("NOT_FOUND:")) {
        return Err(msg.slice(10), StatusByCode[ErrorCode.NOT_FOUND]);
      }
      console.error("[BackupService] restoreSubject error:", e);
      return Err("Greška pri restauraciji podataka predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}