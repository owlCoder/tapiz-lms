import { StatusByCode, ErrorCode } from "../../../../shared/errorCode";
import { Err, Ok, Result } from "../../../../shared/result";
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

  async importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number }>> {
    const sheetResult = await this.sheetBaseRepo.getSheetFull(sheetId);
    if (!sheetResult.ok) return sheetResult;
    const sheet = sheetResult.value;
    if (!sheet) return Err("Tabela nije pronađena", StatusByCode[ErrorCode.NOT_FOUND]);
    if (!(await this.accessHelper.checkAccess(assistantId, sheet.subject.id)))
      return Err("Nemate pristup", StatusByCode[ErrorCode.FORBIDDEN]);

    const enrolledResult = await this.enrollmentQueryRepo.findEnrolledStudents(sheet.subject.id);
    if (!enrolledResult.ok) return enrolledResult;

    const existingIds = new Set(sheet.rows.map(r => r.studentId).filter((id): id is number => id !== null));
    const toAdd = enrolledResult.value.filter(s => !existingIds.has(s.id));

    const results = await Promise.all(
      toAdd.map((s, i) =>
        this.rowRepo.addRow({
          sheet,
          studentId: s.id,
          studentName: `${s.lastName} ${s.firstName}`,
          indexNumber: `${s.smer} ${s.indexNumber}/${s.enrollmentYear}`,
          position: sheet.rows.length + i,
        }),
      ),
    );

    const failed = results.find(r => !r.ok);
    if (failed && !failed.ok) return failed;

    return Ok({ added: toAdd.length });
  }
}