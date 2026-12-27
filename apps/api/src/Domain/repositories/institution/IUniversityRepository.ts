import type { Result } from "../../../shared/result";
import type { University } from "../../models/University";

export interface IUniversityRepository {
  findAll(): Promise<Result<University[]>>;
  findById(id: number): Promise<Result<University | null>>;
  create(data: Omit<University, "id" | "createdAt">): Promise<Result<University>>;
  update(id: number, data: Partial<Omit<University, "id" | "createdAt">>): Promise<Result<University>>;
  hasDependents(id: number): Promise<Result<boolean>>;
  delete(id: number): Promise<Result<void>>;
}
