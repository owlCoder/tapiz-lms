import { MessageCode } from "../../../../shared/errorCode";
import { mapWithConcurrency } from "../../../../shared/mapWithConcurrency";
import { scoreRowLabels } from "../../../../shared/studentIdentity";
import { Ok, Result, ErrCode } from "../../../../shared/result";
import { IAccessHelper } from "../../../../Domain/services/scoresheet/access_helper/IAccessHelper";
import { IScoreRowRepository } from "../../../../Domain/repositories/scoresheet/IScoreRowRepository";
import { IScoreSheetBaseRepository } from "../../../../Domain/repositories/scoresheet/IScoreSheetBaseRepository";
import { IEnrollmentQueryRepository } from "../../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { IEnrollmentService } from "../../../../Domain/services/scoresheet/shared/IEnrollmentService";

export class EnrollmentService implements IEnrollmentService {
  constructor(
    private sheetBaseRepo: IScoreSheetBaseRepository,
    private rowRepo: IScoreRowRepository,
    private enrollmentQueryRepo: IEnrollmentQueryRepository,
    private accessHelper: IAccessHelper,
  ) {}

  async importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number; updated: number }>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return ErrCode(MessageCode.SHEET_NOT_FOUND);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return ErrCode(MessageCode.ACCESS_DENIED);
    if (sheet.isLocked) return ErrCode(MessageCode.SHEET_LOCKED);

    const enrolledResult = await this.enrollmentQueryRepo.findEnrolledStudents(sheet.subject.id);
    if (!enrolledResult.ok) return enrolledResult;

    const enrolledById = new Map(enrolledResult.value.map(s => [s.id, s]));
    const existingRows = sheet.rows.filter(r => r.studentId !== null);
    const existingIds = new Set(existingRows.map(r => r.studentId as number));
    const toAdd = enrolledResult.value.filter(s => !existingIds.has(s.id));

    const added = await this.rowRepo.addRows(
      toAdd.map((student, i) => ({ sheet, studentId: student.id, ...scoreRowLabels(student), position: sheet.rows.length + i })),
    );
    if (!added.ok) return added;

    // Sync name/index for rows that are linked to an enrolled student but may have stale data
    const rowsToSync = existingRows.flatMap((row) => {
      const student = enrolledById.get(row.studentId as number);
      if (!student) return [];
      const labels = scoreRowLabels(student);
      return row.studentName !== labels.studentName || row.indexNumber !== labels.indexNumber ? [{ id: row.id, labels }] : [];
    });

    // Bounded concurrency: a serverless instance has a single pooled connection.
    await mapWithConcurrency(rowsToSync, 5, (row) => this.rowRepo.updateRow(row.id, row.labels));

    return Ok({ added: toAdd.length, updated: rowsToSync.length });
  }
}