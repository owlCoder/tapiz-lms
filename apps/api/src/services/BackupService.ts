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

      const subjectRepo = this.dataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      // Load enrolled students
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

      // Load sessions with attendances
      const sessionRepo = this.dataSource.getRepository(Session);
      const sessions = await sessionRepo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
      });

      const attendanceRepo = this.dataSource.getRepository(Attendance);
      const sessionsData = await Promise.all(
        sessions.map(async (session) => {
          const attendances = await attendanceRepo.find({
            where: { session: { id: session.id } },
            relations: ["student"],
            order: { recordedAt: "ASC" },
          });
          return {
            sessionNumber: session.sessionNumber,
            createdAt: session.createdAt.toISOString(),
            attendances: attendances.map((a) => ({
              studentId: a.student.id,
              recordedAt: a.recordedAt.toISOString(),
            })),
          };
        }),
      );

      // Load score sheets
      const sheetRepo = this.dataSource.getRepository(ScoreSheet);
      const colRepo = this.dataSource.getRepository(ScoreColumn);
      const rowRepo = this.dataSource.getRepository(ScoreRow);
      const cellRepo = this.dataSource.getRepository(ScoreCell);

      const sheets = await sheetRepo.find({
        where: { subject: { id: subjectId } },
        order: { createdAt: "ASC" },
      });

      const scoreSheetsData = await Promise.all(
        sheets.map(async (sheet) => {
          const columns = await colRepo.find({
            where: { sheet: { id: sheet.id } },
            order: { position: "ASC" },
          });
          const rows = await rowRepo.find({
            where: { sheet: { id: sheet.id } },
            order: { position: "ASC" },
          });

          const rowsData = await Promise.all(
            rows.map(async (row, rowIdx) => {
              const cells = await cellRepo.find({
                where: { row: { id: row.id } },
                relations: ["column"],
              });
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
          );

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
            rows: rowsData,
          };
        }),
      );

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

  async restoreSubject(assistantId: number, subjectId: number, backup: SubjectBackupDto): Promise<Result<RestoreResult>> {
    try {
      // Validate backup structure
      if (!backup || backup.version !== 1) {
        return Err("Nevažeći format backup fajla (verzija 1 je obavezna)", StatusByCode[ErrorCode.VALIDATION]);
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

      const subjectRepo = this.dataSource.getRepository(Subject);
      const subject = await subjectRepo.findOne({ where: { id: subjectId }, relations: ["assistant"] });
      if (!subject) return Err("Predmet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      // Update subject metadata
      subject.name = backup.subject.name;
      subject.code = backup.subject.code;
      subject.absenceThreshold = backup.subject.absenceThreshold;
      await subjectRepo.save(subject);

      // Restore enrolled students (by student ID — student must already exist)
      const studentRepo = this.dataSource.getRepository(Student);
      const ssRepo = this.dataSource.getRepository(StudentSubject);

      const studentIdMap = new Map<number, number>(); // backup studentId -> actual studentId

      for (const s of backup.enrolledStudents) {
        const student = await studentRepo.findOneBy({ id: s.id });
        if (!student) {
          // Try finding by indexNumber as fallback
          const byIndex = await studentRepo.findOneBy({ indexNumber: s.indexNumber });
          if (byIndex) {
            studentIdMap.set(s.id, byIndex.id);
            const existing = await ssRepo.findOne({ where: { student: { id: byIndex.id }, subject: { id: subjectId } } });
            if (!existing) {
              await ssRepo.save(ssRepo.create({ student: byIndex, subject }));
              enrolledCount++;
            }
          } else {
            warnings.push(`Student ID ${s.id} (${s.firstName} ${s.lastName}) nije pronađen — preskočen`);
          }
          continue;
        }
        studentIdMap.set(s.id, student.id);
        const existing = await ssRepo.findOne({ where: { student: { id: student.id }, subject: { id: subjectId } } });
        if (!existing) {
          await ssRepo.save(ssRepo.create({ student, subject }));
          enrolledCount++;
        }
      }

      // Restore sessions and attendances
      const sessionRepo = this.dataSource.getRepository(Session);
      const attendanceRepo = this.dataSource.getRepository(Attendance);

      for (const sessionData of backup.sessions) {
        // Check if session with this number already exists
        let session = await sessionRepo.findOne({
          where: { sessionNumber: sessionData.sessionNumber, subject: { id: subjectId } },
        });

        if (!session) {
          session = sessionRepo.create({
            sessionNumber: sessionData.sessionNumber,
            subject,
            qrToken: `restored-${subjectId}-${sessionData.sessionNumber}-${Date.now()}`,
            qrExpiresAt: new Date(0), // expired — cannot be used for check-in
            isActive: false,
            createdAt: new Date(sessionData.createdAt),
          });
          session = await sessionRepo.save(session);
          sessionsRestored++;
        }

        // Restore attendances for this session
        for (const att of sessionData.attendances) {
          const actualStudentId = studentIdMap.get(att.studentId);
          if (actualStudentId === undefined) continue;

          const student = await studentRepo.findOneBy({ id: actualStudentId });
          if (!student) continue;

          const existing = await attendanceRepo.findOne({
            where: { student: { id: actualStudentId }, session: { id: session.id } },
          });
          if (!existing) {
            await attendanceRepo.save(attendanceRepo.create({ student, session, recordedAt: new Date(att.recordedAt) }));
            attendancesRestored++;
          }
        }
      }

      // Restore score sheets
      const assistantRepo = this.dataSource.getRepository(Assistant);
      const assistant = await assistantRepo.findOneBy({ id: assistantId });
      if (!assistant) return Err("Asistent nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

      const sheetRepo = this.dataSource.getRepository(ScoreSheet);
      const colRepo = this.dataSource.getRepository(ScoreColumn);
      const rowRepo = this.dataSource.getRepository(ScoreRow);
      const cellRepo = this.dataSource.getRepository(ScoreCell);

      for (const sheetData of backup.scoreSheets) {
        // Create a new sheet (don't overwrite existing — add as new)
        const sheet = sheetRepo.create({
          name: sheetData.name,
          academicYear: sheetData.academicYear,
          subject,
          assistant,
          isActive: true,
        });
        const savedSheet = await sheetRepo.save(sheet);
        scoreSheetsRestored++;

        // Create columns
        const savedColumns: ScoreColumn[] = [];
        for (const colData of sheetData.columns) {
          const col = colRepo.create({
            name: colData.name,
            type: colData.type as "text" | "number" | "formula",
            formula: colData.formula,
            position: colData.position,
            maxPoints: colData.maxPoints,
            isHidden: colData.isHidden,
            sheet: savedSheet,
          });
          savedColumns.push(await colRepo.save(col));
        }

        // Create rows and cells
        for (const rowData of sheetData.rows) {
          const row = rowRepo.create({
            position: rowData.position,
            studentId: rowData.studentId !== null ? studentIdMap.get(rowData.studentId) ?? rowData.studentId : null,
            studentName: rowData.studentName,
            indexNumber: rowData.indexNumber,
            transferredFromYear: rowData.transferredFromYear,
            sheet: savedSheet,
          });
          const savedRow = await rowRepo.save(row);

          for (const cellData of rowData.cells) {
            const col = savedColumns[cellData.columnIndex];
            if (!col) continue;
            await cellRepo.save(cellRepo.create({ row: savedRow, column: col, value: cellData.value }));
          }
        }
      }

      return Ok({
        subjectId,
        enrolledStudents: enrolledCount,
        sessionsRestored,
        attendancesRestored,
        scoreSheetsRestored,
        warnings,
      });
    } catch (e) {
      console.error("[BackupService] restoreSubject error:", e);
      return Err("Greška pri restauraciji podataka predmeta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
