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

  async exportSubject(assistantId: number, subjectId: number): Promise<Result<SubjectBackupDto>> {
    try {
      const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
      if (!accessResult.ok || !accessResult.value) {
        return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
      }

      // ── 1. Subject ──────────────────────────────────────────────────────────
      const subjectRepo = this.dataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({
        where: { id: subjectId },
        relations: ["assistant"],
      });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      // ── 2. Enrolled students (single query) ─────────────────────────────────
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
        smer: e.student.smer,
        enrollmentYear: e.student.enrollmentYear,
      }));

      // ── 3. Sessions + all attendances (2 queries, no loop) ──────────────────
      const sessionRepo = this.dataSource.getRepository(Session);
      const sessions = await sessionRepo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
      });

      const sessionIds = sessions.map((s) => s.id);

      // Fetch ALL attendances for all sessions in one query
      const attendanceRepo = this.dataSource.getRepository(Attendance);
      const allAttendances =
        sessionIds.length > 0
          ? await attendanceRepo
              .createQueryBuilder("a")
              .leftJoinAndSelect("a.student", "student")
              .where("a.session_id IN (:...sessionIds)", { sessionIds })
              .orderBy("a.recordedAt", "ASC")
              .getMany()
          : [];

      // Group attendances by session id
      const attendancesBySession = new Map<number, typeof allAttendances>();
      for (const att of allAttendances) {
        const sid = (att.session as unknown as { id: number }).id ?? (att as any).sessionId;
        if (!attendancesBySession.has(sid)) attendancesBySession.set(sid, []);
        attendancesBySession.get(sid)!.push(att);
      }

      const sessionsData = sessions.map((session) => ({
        sessionNumber: session.sessionNumber,
        createdAt: session.createdAt.toISOString(),
        attendances: (attendancesBySession.get(session.id) ?? []).map((a) => ({
          studentId: a.student.id,
          recordedAt: a.recordedAt.toISOString(),
        })),
      }));

      // ── 4. Score sheets + all columns, rows, cells (4 queries, no loops) ────
      const sheetRepo = this.dataSource.getRepository(ScoreSheet);
      const sheets = await sheetRepo.find({
        where: { subject: { id: subjectId } },
        order: { createdAt: "ASC" },
      });

      const sheetIds = sheets.map((s) => s.id);

      const colRepo = this.dataSource.getRepository(ScoreColumn);
      const rowRepo = this.dataSource.getRepository(ScoreRow);
      const cellRepo = this.dataSource.getRepository(ScoreCell);

      const [allColumns, allRows] = await Promise.all([
        sheetIds.length > 0
          ? colRepo
              .createQueryBuilder("c")
              .where("c.sheet_id IN (:...sheetIds)", { sheetIds })
              .orderBy("c.position", "ASC")
              .getMany()
          : Promise.resolve([]),

        sheetIds.length > 0
          ? rowRepo
              .createQueryBuilder("r")
              .where("r.sheet_id IN (:...sheetIds)", { sheetIds })
              .orderBy("r.position", "ASC")
              .getMany()
          : Promise.resolve([]),
      ]);

      const rowIds = allRows.map((r) => r.id);
      const allCells =
        rowIds.length > 0
          ? await cellRepo
              .createQueryBuilder("cell")
              .leftJoinAndSelect("cell.column", "column")
              .where("cell.row_id IN (:...rowIds)", { rowIds })
              .getMany()
          : [];

      // Index by sheet id
      const columnsBySheet = new Map<number, ScoreColumn[]>();
      for (const col of allColumns) {
        const sid = (col.sheet as unknown as { id: number }).id ?? (col as any).sheetId;
        if (!columnsBySheet.has(sid)) columnsBySheet.set(sid, []);
        columnsBySheet.get(sid)!.push(col);
      }

      const rowsBySheet = new Map<number, ScoreRow[]>();
      for (const row of allRows) {
        const sid = (row.sheet as unknown as { id: number }).id ?? (row as any).sheetId;
        if (!rowsBySheet.has(sid)) rowsBySheet.set(sid, []);
        rowsBySheet.get(sid)!.push(row);
      }

      // Index cells by row id
      const cellsByRow = new Map<number, ScoreCell[]>();
      for (const cell of allCells) {
        const rid = (cell.row as unknown as { id: number }).id ?? (cell as any).rowId;
        if (!cellsByRow.has(rid)) cellsByRow.set(rid, []);
        cellsByRow.get(rid)!.push(cell);
      }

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
              studentId: row.studentId,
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

      // ── 5. Assemble ─────────────────────────────────────────────────────────
      const backup: SubjectBackupDto = {
        version: 1,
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
  // Uses a single transaction so the whole restore is atomic (all-or-nothing).
  // Sequential loops are unavoidable here (we need inserted IDs before inserting
  // children), but we batch saves inside the transaction to keep it fast.

  async restoreSubject(
    assistantId: number,
    subjectId: number,
    backup: SubjectBackupDto,
  ): Promise<Result<RestoreResult>> {
    try {
      if (!backup || backup.version !== 1) {
        return Err(
          "Nevažeći format backup fajla (verzija 1 je obavezna)",
          StatusByCode[ErrorCode.VALIDATION],
        );
      }

      const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
      if (!accessResult.ok || !accessResult.value) {
        return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
      }

      const warnings: string[] = [];
      let enrolledCount = 0;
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

        // ── Subject metadata ──────────────────────────────────────────────────
        const subject = await subjectRepo.findOne({
          where: { id: subjectId },
          relations: ["assistant"],
        });
        if (!subject) throw new Error("NOT_FOUND:Predmet nije pronađen");

        subject.name = backup.subject.name;
        subject.code = backup.subject.code;
        subject.absenceThreshold = backup.subject.absenceThreshold;
        await subjectRepo.save(subject);

        // ── Students: bulk-fetch by id, then fallback by indexNumber ──────────
        const backupStudentIds = backup.enrolledStudents.map((s) => s.id);
        const foundById = await studentRepo
          .createQueryBuilder("s")
          .where("s.id IN (:...ids)", { ids: backupStudentIds })
          .getMany();
        const byIdMap = new Map(foundById.map((s) => [s.id, s]));

        // Fetch existing enrollments to avoid duplicate-key errors
        const existingEnrollments = await ssRepo.find({
          where: { subject: { id: subjectId } },
          relations: ["student"],
        });
        const alreadyEnrolledIds = new Set(existingEnrollments.map((e) => e.student.id));

        const studentIdMap = new Map<number, number>(); // backup id → actual id
        const newEnrollments: StudentSubject[] = [];

        for (const s of backup.enrolledStudents) {
          let actual = byIdMap.get(s.id) ?? null;

          if (!actual) {
            actual = await studentRepo.findOneBy({ indexNumber: s.indexNumber });
            if (!actual) {
              warnings.push(
                `Student ID ${s.id} (${s.firstName} ${s.lastName}) nije pronađen — preskočen`,
              );
              continue;
            }
          }

          studentIdMap.set(s.id, actual.id);

          if (!alreadyEnrolledIds.has(actual.id)) {
            newEnrollments.push(ssRepo.create({ student: actual, subject }));
            alreadyEnrolledIds.add(actual.id);
            enrolledCount++;
          }
        }
        if (newEnrollments.length) await ssRepo.save(newEnrollments);

        // ── Sessions & attendances ────────────────────────────────────────────
        // Bulk-fetch existing sessions for this subject
        const existingSessions = await sessionRepo.find({
          where: { subject: { id: subjectId } },
        });
        const existingSessionMap = new Map(existingSessions.map((s) => [s.sessionNumber, s]));

        for (const sessionData of backup.sessions) {
          let session = existingSessionMap.get(sessionData.sessionNumber) ?? null;

          if (!session) {
            session = await sessionRepo.save(
              sessionRepo.create({
                sessionNumber: sessionData.sessionNumber,
                subject,
                qrToken: `restored-${subjectId}-${sessionData.sessionNumber}-${Date.now()}`,
                qrExpiresAt: new Date(0),
                isActive: false,
                createdAt: new Date(sessionData.createdAt),
              }),
            );
            sessionsRestored++;
          }

          if (!sessionData.attendances.length) continue;

          // Fetch existing attendances for this session to skip duplicates
          const existingAtts = await attendanceRepo
            .createQueryBuilder("a")
            .select("a.student_id", "sid")
            .where("a.session_id = :sid", { sid: session.id })
            .getRawMany<{ sid: number }>();
          const existingAttSids = new Set(existingAtts.map((r) => r.sid));

          const newAtts: Attendance[] = [];
          for (const att of sessionData.attendances) {
            const actualStudentId = studentIdMap.get(att.studentId);
            if (actualStudentId === undefined || existingAttSids.has(actualStudentId)) continue;

            const student = await studentRepo.findOneBy({ id: actualStudentId });
            if (!student) continue;

            newAtts.push(
              attendanceRepo.create({
                student,
                session,
                recordedAt: new Date(att.recordedAt),
              }),
            );
            existingAttSids.add(actualStudentId);
            attendancesRestored++;
          }
          if (newAtts.length) await attendanceRepo.save(newAtts);
        }

        // ── Score sheets ──────────────────────────────────────────────────────
        const assistant = await assistantRepo.findOneBy({ id: assistantId });
        if (!assistant) throw new Error("NOT_FOUND:Asistent nije pronađen");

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

          // Bulk-insert columns
          const colEntities = sheetData.columns.map((c) =>
            colRepo.create({
              name: c.name,
              type: c.type as "text" | "number" | "formula",
              formula: c.formula,
              position: c.position,
              maxPoints: c.maxPoints,
              isHidden: c.isHidden,
              sheet,
            }),
          );
          const savedColumns = await colRepo.save(colEntities);

          for (const rowData of sheetData.rows) {
            const row = await rowRepo.save(
              rowRepo.create({
                position: rowData.position,
                studentId:
                  rowData.studentId !== null
                    ? studentIdMap.get(rowData.studentId) ?? rowData.studentId
                    : null,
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

      return Ok({
        subjectId,
        enrolledStudents: enrolledCount,
        sessionsRestored,
        attendancesRestored,
        scoreSheetsRestored,
        warnings,
      });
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
