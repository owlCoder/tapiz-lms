import { Result } from "../../../../shared/result";

export interface IEnrollmentService {
  importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number; updated: number }>>;
}