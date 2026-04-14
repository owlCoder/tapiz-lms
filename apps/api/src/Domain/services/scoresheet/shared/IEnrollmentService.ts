import { Result } from "../../../../core/Result";

export interface IEnrollmentService {
  importStudents(assistantId: number, sheetId: number): Promise<Result<{ added: number }>>;
}