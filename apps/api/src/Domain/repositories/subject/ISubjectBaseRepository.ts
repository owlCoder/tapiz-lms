import { Result } from "../../../shared/result";
import { Subject } from "../../models/Subject";

export interface ISubjectBaseRepository {
  findAll(): Promise<Result<Subject[]>>;
  findAllByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  findById(id: number): Promise<Result<Subject | null>>;
  findByCode(code: string): Promise<Result<Subject | null>>;
  findByNameCodeYear(name: string, code: string, academicYear: string): Promise<Result<Subject | null>>;
  findByEnrollCode(enrollCode: string): Promise<Result<Subject | null>>;
  setEnrollCode(subjectId: number, enrollCode: string): Promise<Result<Subject>>;
  save(subject: Partial<Subject>): Promise<Result<Subject>>;
  update(subject: Subject): Promise<Result<Subject>>;
  findInactiveByAssistant(assistantId: number): Promise<Result<Subject[]>>;
  reorder(assistantId: number, orderedIds: number[]): Promise<Result<void>>;
}
