import { MessageCode } from "../../../../shared/errorCode";
import { mapWithConcurrency } from "../../../../shared/mapWithConcurrency";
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

    const enrolledResult = await this.enrollmentQueryRepo.findEnrolledStudents(sheet.subject.id);
    if (!enrolledResult.ok) return enrolledResult;

    const enrolledById = new Map(enrolledResult.value.map(s => [s.id, s]));
    const existingRows = sheet.rows.filter(r => r.studentId !== null);
    const existingIds = new Set(existingRows.map(r => r.studentId as number));
    const toAdd = enrolledResult.value.filter(s => !existingIds.has(s.id));

    // Add missing students (bounded concurrency: avoid firing 100+ concurrent
    // writes at the single-connection pg.Pool on a serverless instance)
    const addResults = await mapWithConcurrency(toAdd, 5, (s, i) =>
      this.rowRepo.addRow({
        sheet,
        studentId: s.id,
        studentName: `${s.lastName} ${s.firstName}`,
        indexNumber: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
        position: sheet.rows.length + i,
      }),
    );
    const failed = addResults.find(r => !r.ok);
    if (failed && !failed.ok) return failed;

    // Sync name/index for rows that are linked to an enrolled student but may have stale data
    const rowsToSync = existingRows.filter(r => {
      if (!enrolledById.has(r.studentId as number)) return false;
      const s = enrolledById.get(r.studentId as number)!;
      const freshName = `${s.lastName} ${s.firstName}`;
      const freshIndex = `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`;
      return r.studentName !== freshName || r.indexNumber !== freshIndex;
    });

    await mapWithConcurrency(rowsToSync, 5, r => {
      const s = enrolledById.get(r.studentId as number)!;
      return this.rowRepo.updateRow(r.id, {
        studentName: `${s.lastName} ${s.firstName}`,
        indexNumber: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
      });
    });

    return Ok({ added: toAdd.length, updated: rowsToSync.length });
  }
}