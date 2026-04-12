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

      // 1. Subject
      const subjectRepo = this.dataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({
        where: { id: subjectId },
        relations: ["assistant"],
      });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      // 2. Enrolled students (single query)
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

      // 3. Sessions
      const sessionRepo = this.dataSource.getRepository(Session);
      const sessions = await sessionRepo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
      });
      const sessionIds = sessions.map((s) => s.id);

      // 4. All attendances — one query, grouped by raw session_id.
      //    TypeORM does NOT hydrate att.session unless you join it.
      //    getRawAndEntities() exposes the raw SQL row alongside the entity,
      //    so we can read the FK column (a_session_id) without an extra join.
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
          studentId: a.student.id,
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

      // 6-8. All columns, rows, cells — one query each, grouped by raw FK column.
      const columnsBySheet = new Map<number, ScoreColumn[]>();
      const rowsBySheet = new Map<number, ScoreRow[]>();
      const cellsByRow = new Map<number, ScoreCell[]>();

      if (sheetIds.length > 0) {
        // Columns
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

        // Rows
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

        // Cells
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

      // 9. Assemble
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

  // restoreSubject — wrapped in a single transaction (all-or-nothing).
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

        // Subject metadata
        const subject = await subjectRepo.findOne({
          where: { id: subjectId },
          relations: ["assistant"],
        });
        if (!subject) throw new Error("NOT_FOUND:Predmet nije pronađen");

        subject.name = backup.subject.name;
        subject.code = backup.subject.code;
        subject.absenceThreshold = backup.subject.absenceThreshold;
        await subjectRepo.save(subject);

        // Students: bulk-fetch by id, fallback by indexNumber
        const backupStudentIds = backup.enrolledStudents.map((s) => s.id);
        const foundById = await studentRepo
          .createQueryBuilder("s")
          .where("s.id IN (:...ids)", { ids: backupStudentIds })
          .getMany();
        const byIdMap = new Map(foundById.map((s) => [s.id, s]));

        const existingEnrollments = await ssRepo.find({
          where: { subject: { id: subjectId } },
          relations: ["student"],
        });
        const alreadyEnrolledIds = new Set(existingEnrollments.map((e) => e.student.id));

        const studentIdMap = new Map<number, number>();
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

        // Sessions & attendances
        const existingSessions = await sessionRepo.find({ where: { subject: { id: subjectId } } });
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
              attendanceRepo.create({ student, session, recordedAt: new Date(att.recordedAt) }),
            );
            existingAttSids.add(actualStudentId);
            attendancesRestored++;
          }
          if (newAtts.length) await attendanceRepo.save(newAtts);
        }

        // Score sheets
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