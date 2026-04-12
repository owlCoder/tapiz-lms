import { Result } from "../../core/Result";
import { SubjectBackupDto, RestoreResult } from "../dto/SubjectBackupDto";

export interface IBackupService {
  exportSubject(assistantId: number, subjectId: number): Promise<Result<SubjectBackupDto>>;
  restoreSubject(assistantId: number, subjectId: number, backup: SubjectBackupDto): Promise<Result<RestoreResult>>;
}
