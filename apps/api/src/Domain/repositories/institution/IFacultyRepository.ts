import type { Result } from "../../../shared/result";
import type { Faculty } from "../../models/Faculty";

export interface IFacultyRepository {
  findAll(): Promise<Result<Faculty[]>>;
  findById(id: number): Promise<Result<Faculty | null>>;
  findByUniversity(universityId: number): Promise<Result<Faculty[]>>;
  create(data: Omit<Faculty, "id" | "createdAt">): Promise<Result<Faculty>>;
  update(id: number, data: Partial<Omit<Faculty, "id" | "createdAt">>): Promise<Result<Faculty>>;
  hasDependents(id: number): Promise<Result<boolean>>;
  delete(id: number): Promise<Result<void>>;
}
